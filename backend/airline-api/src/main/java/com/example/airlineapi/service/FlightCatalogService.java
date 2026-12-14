package com.example.airlineapi.service;

import com.example.airlineapi.dto.AircraftMonthlyScheduleResponse;
import com.example.airlineapi.dto.AircraftMonthlyScheduleResponse.DailySchedule;
import com.example.airlineapi.dto.AircraftScheduleResponse;
import com.example.airlineapi.dto.AircraftSummary;
import com.example.airlineapi.dto.CreateFlightRequest;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.dto.OperationUpdateRequest;
import com.example.airlineapi.dto.StatusRequest;
import com.example.airlineapi.dto.UpdateFlightRequest;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.exception.NotFoundException;
import com.example.airlineapi.model.FlightRecord;
import com.example.airlineapi.model.OperationPhase;
import com.example.airlineapi.repository.FlightRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Danh mục chuyến bay, đội tàu bay và tiến trình khai thác của hãng (lưu trong airline_db).
 */
@Service
public class FlightCatalogService {
    private static final Set<String> STATUSES = Set.of("SCHEDULED", "DELAYED", "CANCELLED");

    private final FlightRepository repository;
    private final FlightGenerator generator;

    public FlightCatalogService(FlightRepository repository, FlightGenerator generator) {
        this.repository = repository;
        this.generator = generator;
    }

    /** Chuyến bay theo khoảng ngày bay gốc, lọc tùy chọn theo tuyến và mã máy bay; sắp theo giờ đi. */
    @Transactional(readOnly = true)
    public List<FlightData> search(String from, String to, LocalDate dateFrom, LocalDate dateTo, String aircraftCode) {
        String normAircraft = normalizeOptionalCode(aircraftCode);
        return repository.findByFlightDateBetweenOrderByDepartureTime(dateFrom, dateTo).stream()
                .filter(f -> from == null || f.getDepartureAirport().equals(from))
                .filter(f -> to == null || f.getArrivalAirport().equals(to))
                .filter(f -> normAircraft == null || normAircraft.equalsIgnoreCase(f.getAircraftCode()))
                .map(FlightRecord::toData)
                .toList();
    }

    /** Danh sách chuyến dành cho admin: lọc theo ngày (mặc định hôm nay), trạng thái, tuyến, máy bay, tiến trình. */
    @Transactional(readOnly = true)
    public List<FlightData> listForAdmin(LocalDate date, String status, String from, String to,
                                         String aircraftCode, String operationPhase) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        String normFrom = normalizeAirport(from, true);
        String normTo = normalizeAirport(to, true);
        String normStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        if (normStatus != null && !STATUSES.contains(normStatus)) {
            throw new BadRequestException("Trạng thái phải là SCHEDULED, DELAYED hoặc CANCELLED");
        }
        String normPhase = (operationPhase == null || operationPhase.isBlank())
                ? null
                : OperationPhase.parse(operationPhase).name();

        return search(normFrom, normTo, targetDate, targetDate, aircraftCode).stream()
                .filter(f -> normStatus == null || normStatus.equals(f.status()))
                .filter(f -> normPhase == null || normPhase.equals(f.operationPhase()))
                .toList();
    }

    @Transactional(readOnly = true)
    public FlightData find(String flightNumber, LocalDate date) {
        return findRecord(flightNumber, date).toData();
    }

    /** Tổng quan đội tàu bay của hãng trong một ngày (mặc định hôm nay). */
    @Transactional(readOnly = true)
    public List<AircraftSummary> listAircraft(LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        List<FlightData> allOnDate = repository.findByFlightDateOrderByDepartureTimeAsc(targetDate).stream()
                .map(FlightRecord::toData)
                .toList();

        return generator.fleet().stream().map(spec -> {
            List<FlightData> legs = allOnDate.stream()
                    .filter(f -> spec.code().equalsIgnoreCase(f.aircraftCode()))
                    .sorted(Comparator.comparing(f -> f.legSequence() == null ? 999 : f.legSequence()))
                    .toList();
            int delayed = (int) legs.stream().filter(FlightData::delayed).count();
            FlightData active = pickActiveLeg(legs);
            return new AircraftSummary(
                    spec.code(),
                    spec.type(),
                    spec.homeBase(),
                    legs.size(),
                    delayed,
                    active != null ? active.flightNumber() : null,
                    active != null ? active.from() + " -> " + active.to() : null,
                    active != null ? active.operationPhase() : OperationPhase.SCHEDULED.name(),
                    active != null ? active.operationPhaseLabel() : OperationPhase.SCHEDULED.label());
        }).toList();
    }

    /** Lịch chặng hằng ngày của 1 máy bay cụ thể (có delay không, tiến trình đang khai thác thế nào). */
    @Transactional(readOnly = true)
    public AircraftScheduleResponse getAircraftSchedule(String aircraftCode, LocalDate date) {
        if (aircraftCode == null || aircraftCode.isBlank()) {
            throw new BadRequestException("Cần nhập mã máy bay (VD: VN-A601)");
        }
        String code = aircraftCode.trim().toUpperCase();
        LocalDate targetDate = date != null ? date : LocalDate.now();
        List<FlightData> legs = repository
                .findByAircraftCodeAndFlightDateOrderByLegSequenceAscDepartureTimeAsc(code, targetDate)
                .stream()
                .map(FlightRecord::toData)
                .toList();

        FlightGenerator.AircraftSpec spec = generator.findAircraft(code);
        if (spec == null && legs.isEmpty()) {
            throw new NotFoundException("Không tìm thấy máy bay " + code);
        }

        String aircraftType = spec != null ? spec.type()
                : legs.stream().map(FlightData::aircraftType).filter(t -> t != null && !t.isBlank()).findFirst().orElse("Unknown");
        int delayed = (int) legs.stream().filter(FlightData::delayed).count();
        int cancelled = (int) legs.stream().filter(f -> "CANCELLED".equals(f.status())).count();
        FlightData active = pickActiveLeg(legs);

        return new AircraftScheduleResponse(
                code,
                aircraftType,
                targetDate,
                legs.size(),
                delayed,
                cancelled,
                active != null ? active.flightNumber() : null,
                active != null ? active.operationPhase() : OperationPhase.SCHEDULED.name(),
                active != null ? active.operationPhaseLabel() : OperationPhase.SCHEDULED.label(),
                legs);
    }

    /** Lịch trình hằng tháng của 1 máy bay cụ thể (VD: VN-A601 trong tháng 2027-01), gom nhóm theo từng ngày. */
    @Transactional(readOnly = true)
    public AircraftMonthlyScheduleResponse getAircraftMonthlySchedule(String aircraftCode, YearMonth month) {
        if (aircraftCode == null || aircraftCode.isBlank()) {
            throw new BadRequestException("Cần nhập mã máy bay (VD: VN-A601)");
        }
        String code = aircraftCode.trim().toUpperCase();
        YearMonth targetMonth = month != null ? month : YearMonth.now();
        LocalDate start = targetMonth.atDay(1);
        LocalDate end = targetMonth.atEndOfMonth();

        List<FlightRecord> records = repository
                .findByAircraftCodeAndFlightDateBetweenOrderByFlightDateAscLegSequenceAscDepartureTimeAsc(code, start, end);
        FlightGenerator.AircraftSpec spec = generator.findAircraft(code);
        if (spec == null && records.isEmpty()) {
            throw new NotFoundException("Không tìm thấy máy bay " + code);
        }

        String aircraftType = spec != null ? spec.type()
                : records.stream().map(FlightRecord::getAircraftType)
                        .filter(t -> t != null && !t.isBlank()).findFirst().orElse("Unknown");
        String homeBase = spec != null ? spec.homeBase() : "";

        Map<LocalDate, List<FlightData>> byDate = new LinkedHashMap<>();
        for (FlightRecord r : records) {
            byDate.computeIfAbsent(r.getFlightDate(), d -> new ArrayList<>()).add(r.toData());
        }

        List<DailySchedule> days = new ArrayList<>();
        int totalLegs = 0;
        int delayedLegs = 0;
        int cancelledLegs = 0;
        long totalMinutes = 0;

        for (LocalDate d = start; !d.isAfter(end); d = d.plusDays(1)) {
            List<FlightData> dayLegs = byDate.getOrDefault(d, List.of());
            int dTotal = dayLegs.size();
            int dDelayed = (int) dayLegs.stream().filter(FlightData::delayed).count();
            int dCancelled = (int) dayLegs.stream().filter(f -> "CANCELLED".equals(f.status())).count();
            long dMinutes = dayLegs.stream()
                    .filter(f -> !"CANCELLED".equals(f.status()))
                    .mapToLong(f -> Math.max(0, Duration.between(f.departureTime(), f.arrivalTime()).toMinutes()))
                    .sum();
            String routes = dayLegs.stream()
                    .map(f -> f.from() + "→" + f.to())
                    .distinct()
                    .collect(Collectors.joining(", "));

            days.add(new DailySchedule(d, d.getDayOfWeek().name(), dTotal, dDelayed, dCancelled, dMinutes, routes, dayLegs));
            totalLegs += dTotal;
            delayedLegs += dDelayed;
            cancelledLegs += dCancelled;
            totalMinutes += dMinutes;
        }

        int scheduledLegs = Math.max(0, totalLegs - delayedLegs - cancelledLegs);
        double onTimeRate = totalLegs == 0 ? 100.0 : Math.round((scheduledLegs * 1000.0) / totalLegs) / 10.0;
        double totalHours = Math.round((totalMinutes / 60.0) * 10.0) / 10.0;

        return new AircraftMonthlyScheduleResponse(
                code, aircraftType, homeBase, targetMonth.toString(), start, end,
                byDate.size(), totalLegs, scheduledLegs, delayedLegs, cancelledLegs,
                onTimeRate, totalMinutes, totalHours, days);
    }

    private FlightData pickActiveLeg(List<FlightData> legs) {
        if (legs.isEmpty()) return null;
        // Ưu tiên chặng đang khai thác tích cực (nạp nhiên liệu, lên máy bay, chuẩn bị cất cánh, khởi hành, đang bay)
        for (FlightData leg : legs) {
            String p = leg.operationPhase();
            if ("REFUELING".equals(p) || "BOARDING".equals(p) || "PREPARING_TAKEOFF".equals(p)
                    || "DEPARTING".equals(p) || "IN_FLIGHT".equals(p)) {
                return leg;
            }
        }
        // Nếu chưa có chặng nào đang diễn ra, chọn chặng kế tiếp còn lịch
        for (FlightData leg : legs) {
            if ("SCHEDULED".equals(leg.operationPhase())) {
                return leg;
            }
        }
        return legs.get(legs.size() - 1);
    }

    /** Admin / Điều hành tạo chuyến bay mới. */
    @Transactional
    public FlightData createFlight(CreateFlightRequest req) {
        if (req == null) {
            throw new BadRequestException("Thiếu dữ liệu chuyến bay");
        }
        String number = req.getFlightNumber() == null ? "" : req.getFlightNumber().trim().toUpperCase();
        if (!number.matches("[A-Z0-9]{2,10}")) {
            throw new BadRequestException("Số hiệu chuyến bay không hợp lệ (2-10 ký tự chữ/số)");
        }
        String from = normalizeAirport(req.getFrom(), false);
        String to = normalizeAirport(req.getTo(), false);
        if (from.equals(to)) {
            throw new BadRequestException("Sân bay đi và sân bay đến phải khác nhau");
        }
        if (req.getDepartureTime() == null || req.getArrivalTime() == null) {
            throw new BadRequestException("Cần nhập đầy đủ giờ cất cánh và giờ hạ cánh");
        }
        if (!req.getArrivalTime().isAfter(req.getDepartureTime())) {
            throw new BadRequestException("Giờ hạ cánh phải sau giờ cất cánh");
        }
        LocalDate flightDate = req.getDate() != null ? req.getDate() : req.getDepartureTime().toLocalDate();
        if (flightDate.isBefore(LocalDate.now())) {
            throw new BadRequestException("Ngày bay không được ở quá khứ");
        }
        if (req.getBaseFare() == null || req.getBaseFare() <= 0) {
            throw new BadRequestException("Giá cơ bản phải lớn hơn 0");
        }
        String flightId = number + "-" + flightDate;
        if (repository.existsByFlightId(flightId)) {
            throw new BadRequestException("Chuyến bay " + number + " ngày " + flightDate + " đã tồn tại");
        }

        String airline = (req.getAirline() == null || req.getAirline().isBlank())
                ? FlightGenerator.AIRLINE
                : req.getAirline().trim();
        String aircraftCode = normalizeOptionalCode(req.getAircraftCode());
        if (aircraftCode == null) {
            aircraftCode = "VN-A606";
        }
        FlightGenerator.AircraftSpec spec = generator.findAircraft(aircraftCode);
        String aircraftType = (req.getAircraftType() != null && !req.getAircraftType().isBlank())
                ? req.getAircraftType().trim()
                : (spec != null ? spec.type() : "Airbus A321neo");
        String gate = normalizeOptionalCode(req.getGate());
        if (gate == null) {
            gate = "G01";
        }

        FlightData data = new FlightData(
                flightId, number, airline, from, to,
                req.getDepartureTime(), req.getArrivalTime(),
                req.getBaseFare(), "SCHEDULED", null,
                aircraftCode, aircraftType,
                req.getLegSequence() != null ? req.getLegSequence() : 1,
                gate, false, 0,
                OperationPhase.SCHEDULED.name(), OperationPhase.SCHEDULED.label(),
                null, LocalDateTime.now());
        return repository.save(FlightRecord.from(data, flightDate, "ADMIN")).toData();
    }

    /** Admin / Điều hành sửa giờ bay, giá cơ bản và thông tin máy bay/cổng. */
    @Transactional
    public FlightData updateFlight(String flightNumber, LocalDate date, UpdateFlightRequest req) {
        if (req == null) {
            throw new BadRequestException("Thiếu dữ liệu cập nhật");
        }
        FlightRecord current = findRecord(flightNumber, date);
        if ("CANCELLED".equals(current.getStatus())) {
            throw new BadRequestException("Chuyến đã bị hủy, không thể chỉnh sửa");
        }
        if (current.getDepartureTime().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Chuyến bay đã khởi hành, không thể chỉnh sửa");
        }

        LocalDateTime dep = req.getDepartureTime() != null ? req.getDepartureTime() : current.getDepartureTime();
        LocalDateTime arr = req.getArrivalTime() != null ? req.getArrivalTime() : current.getArrivalTime();
        long fare = req.getBaseFare() != null ? req.getBaseFare() : current.getBaseFare();

        if (!arr.isAfter(dep)) {
            throw new BadRequestException("Giờ hạ cánh phải sau giờ cất cánh");
        }
        if (fare <= 0) {
            throw new BadRequestException("Giá cơ bản phải lớn hơn 0");
        }

        current.setDepartureTime(dep);
        current.setArrivalTime(arr);
        current.setBaseFare(fare);
        if ("SCHEDULED".equals(current.getStatus())) {
            current.setOriginalDepartureTime(dep);
            current.setDelayMinutes(0);
        } else if (dep.isAfter(current.getOriginalDepartureTime())) {
            current.setDelayMinutes((int) Duration.between(current.getOriginalDepartureTime(), dep).toMinutes());
        }
        if (req.getAircraftCode() != null && !req.getAircraftCode().isBlank()) {
            String code = req.getAircraftCode().trim().toUpperCase();
            current.setAircraftCode(code);
            FlightGenerator.AircraftSpec spec = generator.findAircraft(code);
            if (req.getAircraftType() == null && spec != null) {
                current.setAircraftType(spec.type());
            }
        }
        if (req.getAircraftType() != null && !req.getAircraftType().isBlank()) {
            current.setAircraftType(req.getAircraftType().trim());
        }
        if (req.getLegSequence() != null && req.getLegSequence() > 0) {
            current.setLegSequence(req.getLegSequence());
        }
        if (req.getGate() != null && !req.getGate().isBlank()) {
            current.setGate(req.getGate().trim().toUpperCase());
        }
        current.setUpdatedAt(LocalDateTime.now());
        return repository.save(current).toData();
    }

    /** Admin / Điều hành đổi trạng thái chuyến (hoãn, hủy, khôi phục đúng giờ). */
    @Transactional
    public FlightData changeStatus(String flightNumber, LocalDate date, StatusRequest request) {
        if (request == null) {
            throw new BadRequestException("Thiếu dữ liệu trạng thái");
        }
        FlightRecord current = findRecord(flightNumber, date);
        String target = request.getStatus() == null ? "" : request.getStatus().trim().toUpperCase();

        if (!STATUSES.contains(target)) {
            throw new BadRequestException("Trạng thái phải là SCHEDULED, DELAYED hoặc CANCELLED");
        }
        if (current.getDepartureTime().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Chuyến bay đã khởi hành, không đổi trạng thái được");
        }
        if ("CANCELLED".equals(current.getStatus())) {
            throw new BadRequestException("Chuyến đã bị hủy, không thể đổi lại trạng thái");
        }
        if (target.equals(current.getStatus()) && !"DELAYED".equals(target)) {
            throw new BadRequestException("Chuyến đang ở trạng thái " + target);
        }

        Duration duration = Duration.between(current.getDepartureTime(), current.getArrivalTime());
        LocalDateTime dep = current.getOriginalDepartureTime();
        String reason = request.getReason();
        int delayMins = 0;

        if ("DELAYED".equals(target)) {
            if (request.getNewDepartureTime() != null) {
                if (!request.getNewDepartureTime().isAfter(current.getOriginalDepartureTime())) {
                    throw new BadRequestException("Giờ cất cánh mới phải sau giờ cất cánh gốc");
                }
                dep = request.getNewDepartureTime();
            } else {
                dep = current.getDepartureTime().isAfter(current.getOriginalDepartureTime())
                        ? current.getDepartureTime()
                        : current.getOriginalDepartureTime().plusMinutes(30);
            }
            delayMins = (int) Duration.between(current.getOriginalDepartureTime(), dep).toMinutes();
            if (reason == null || reason.isBlank()) {
                reason = "Hãng thông báo hoãn chuyến";
            }
        } else if ("CANCELLED".equals(target)) {
            dep = current.getDepartureTime();
            delayMins = current.getDelayMinutes();
            if (reason == null || reason.isBlank()) {
                reason = "Hãng hủy chuyến";
            }
            current.setOperationPhase(OperationPhase.CANCELLED.name());
            current.setOperationManual(true);
            current.setOperationUpdatedAt(LocalDateTime.now());
        } else {
            reason = null;   // SCHEDULED: khôi phục đúng giờ gốc
            delayMins = 0;
        }

        current.setStatus(target);
        current.setStatusReason(cut(reason, 255));
        current.setDepartureTime(dep);
        current.setArrivalTime(dep.plus(duration));
        current.setDelayMinutes(delayMins);
        current.setUpdatedAt(LocalDateTime.now());
        return repository.save(current).toData();
    }

    /**
     * Điều hành bay cập nhật tiến trình khai thác thực tế của chuyến
     * (đang nạp nhiên liệu, đang lên máy bay, đang chuẩn bị cất cánh, đang khởi hành, đang bay, đã hạ cánh).
     */
    @Transactional
    public FlightData updateOperationPhase(String flightNumber, LocalDate date, OperationUpdateRequest req) {
        if (req == null) {
            throw new BadRequestException("Thiếu thông tin cập nhật tiến trình khai thác");
        }
        FlightRecord current = findRecord(flightNumber, date);
        if ("CANCELLED".equals(current.getStatus())) {
            throw new BadRequestException("Chuyến bay đã bị hủy, không thể cập nhật tiến trình khai thác");
        }
        OperationPhase phase = OperationPhase.parse(req.getOperationPhase());
        if (phase == OperationPhase.CANCELLED) {
            throw new BadRequestException("Hãy dùng endpoint đổi trạng thái (/status) để hủy chuyến bay");
        }

        current.setOperationPhase(phase.name());
        current.setOperationManual(true);
        if (req.getGate() != null && !req.getGate().isBlank()) {
            current.setGate(req.getGate().trim().toUpperCase());
        }
        if (req.getNote() != null) {
            current.setOperationNote(cut(req.getNote().trim(), 255));
        }
        LocalDateTime now = LocalDateTime.now();
        current.setOperationUpdatedAt(now);
        current.setUpdatedAt(now);
        return repository.save(current).toData();
    }

    public FlightRecord findRecord(String flightNumber, LocalDate date) {
        return repository.findByFlightId(flightNumber.trim().toUpperCase() + "-" + date)
                .orElseThrow(() -> new NotFoundException(
                        "Không có chuyến " + flightNumber + " vào ngày " + date));
    }

    private String cut(String text, int max) {
        return text == null || text.length() <= max ? text : text.substring(0, max);
    }

    private String normalizeOptionalCode(String code) {
        if (code == null || code.isBlank()) return null;
        return code.trim().toUpperCase();
    }

    private String normalizeAirport(String code, boolean allowBlank) {
        if (code == null || code.isBlank()) {
            if (allowBlank) return null;
            throw new BadRequestException("Cần nhập mã sân bay (3 chữ cái)");
        }
        String norm = code.trim().toUpperCase();
        if (!norm.matches("[A-Z]{3}")) {
            throw new BadRequestException("Mã sân bay phải gồm 3 chữ cái");
        }
        return norm;
    }
}
