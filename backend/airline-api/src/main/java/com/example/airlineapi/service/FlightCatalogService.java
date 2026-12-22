package com.example.airlineapi.service;

import com.example.airlineapi.dto.AircraftMonthlyScheduleResponse;
import com.example.airlineapi.dto.AircraftMonthlyScheduleResponse.DailySchedule;
import com.example.airlineapi.dto.AircraftScheduleResponse;
import com.example.airlineapi.dto.AircraftSummary;
import com.example.airlineapi.dto.BatchCreateFlightRequest;
import com.example.airlineapi.dto.BatchCreateFlightResponse.BatchConflict;
import com.example.airlineapi.dto.CreateFlightRequest;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.dto.OperationUpdateRequest;
import com.example.airlineapi.dto.StatusRequest;
import com.example.airlineapi.dto.SwapAircraftRequest;
import com.example.airlineapi.dto.UpdateFlightRequest;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.exception.NotFoundException;
import com.example.airlineapi.model.AircraftRecord;
import com.example.airlineapi.model.FlightRecord;
import com.example.airlineapi.model.OperationPhase;
import com.example.airlineapi.model.CheckInRecord;
import com.example.airlineapi.repository.AircraftRepository;
import com.example.airlineapi.repository.CheckInRepository;
import com.example.airlineapi.repository.FlightRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Danh mục chuyến bay, đội tàu bay và điều hành khai thác (OCC) của hãng (lưu trong airline_db).
 * - Ràng buộc quay đầu tàu bay tối thiểu 35 phút (Turnaround) & kiểm tra trạng thái AOG/bảo dưỡng.
 * - Phát hiện và hỗ trợ dời dây chuyền (Rotational Delay) khi chặng trước bị hoãn.
 * - State machine tiến trình khai thác bay + tự ghi nhận ATD/ATA.
 * - Vòng đời DRAFT -> PUBLISHED, tạo lịch hàng loạt (Batch), đổi tàu bay (Aircraft Swap).
 */
@Service
public class FlightCatalogService {
    private static final Set<String> STATUSES = Set.of("SCHEDULED", "DELAYED", "CANCELLED");
    private static final Set<String> PUBLISH_STATUSES = Set.of(FlightRecord.PUBLISH_DRAFT, FlightRecord.PUBLISH_PUBLISHED);
    private static final Set<String> DELAY_CODES = Set.of("WEATHER", "TECHNICAL", "ATC", "ROTATIONAL", "OPERATIONAL");
    private static final long MIN_TURNAROUND_MINUTES = 35;
    private static final int MAX_BATCH_DAYS = 60;
    private static final DateTimeFormatter HHMM = DateTimeFormatter.ofPattern("HH:mm");

    public record StatusChangeResult(FlightData flight, List<FlightData> affectedLegs, boolean cascaded) {}
    public record SwapAircraftResult(FlightData flight, String oldAircraftCode) {}
    public record BatchCreateResult(int totalRequested, String publishStatus,
                                    List<FlightData> flights, List<BatchConflict> conflicts) {}

    private final FlightRepository repository;
    private final AircraftRepository aircraftRepository;
    private final AircraftFleetService fleetService;
    private final FlightGenerator generator;
    private final CheckInRepository checkInRepository;

    public FlightCatalogService(FlightRepository repository,
                                AircraftRepository aircraftRepository,
                                AircraftFleetService fleetService,
                                FlightGenerator generator,
                                CheckInRepository checkInRepository) {
        this.repository = repository;
        this.aircraftRepository = aircraftRepository;
        this.fleetService = fleetService;
        this.generator = generator;
        this.checkInRepository = checkInRepository;
    }

    /** Chuyến bay công khai (chỉ PUBLISHED) theo khoảng ngày bay gốc, lọc theo tuyến và mã máy bay; sắp theo giờ đi. */
    @Transactional(readOnly = true)
    public List<FlightData> search(String from, String to, LocalDate dateFrom, LocalDate dateTo, String aircraftCode) {
        String normAircraft = normalizeOptionalCode(aircraftCode);
        return repository.findByFlightDateBetweenOrderByDepartureTime(dateFrom, dateTo).stream()
                .filter(f -> !f.isDraft())
                .filter(f -> from == null || f.getDepartureAirport().equals(from))
                .filter(f -> to == null || f.getArrivalAirport().equals(to))
                .filter(f -> normAircraft == null || normAircraft.equalsIgnoreCase(f.getAircraftCode()))
                .map(FlightRecord::toData)
                .toList();
    }

    /** Danh sách chuyến dành cho admin (gồm cả DRAFT & PUBLISHED): lọc theo ngày, trạng thái, tuyến, máy bay, tiến trình, trạng thái phát hành. */
    @Transactional(readOnly = true)
    public List<FlightData> listForAdmin(LocalDate date, String status, String from, String to,
                                         String aircraftCode, String operationPhase, String publishStatus) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        String normFrom = normalizeAirport(from, true);
        String normTo = normalizeAirport(to, true);
        String normAircraft = normalizeOptionalCode(aircraftCode);
        String normStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        if (normStatus != null && !STATUSES.contains(normStatus)) {
            throw new BadRequestException("Trạng thái phải là SCHEDULED, DELAYED hoặc CANCELLED");
        }
        String normPhase = (operationPhase == null || operationPhase.isBlank())
                ? null
                : OperationPhase.parse(operationPhase).name();
        String normPublish = (publishStatus == null || publishStatus.isBlank() || "ALL".equalsIgnoreCase(publishStatus))
                ? null
                : normalizePublishStatus(publishStatus, null);

        return repository.findByFlightDateOrderByDepartureTimeAsc(targetDate).stream()
                .filter(f -> normFrom == null || f.getDepartureAirport().equals(normFrom))
                .filter(f -> normTo == null || f.getArrivalAirport().equals(normTo))
                .filter(f -> normAircraft == null || normAircraft.equalsIgnoreCase(f.getAircraftCode()))
                .filter(f -> normPublish == null || normPublish.equalsIgnoreCase(f.getPublishStatus()))
                .map(FlightRecord::toData)
                .filter(f -> normStatus == null || normStatus.equals(f.status()))
                .filter(f -> normPhase == null || normPhase.equals(f.operationPhase()))
                .toList();
    }

    @Transactional(readOnly = true)
    public FlightData find(String flightNumber, LocalDate date) {
        return findRecord(flightNumber, date).toData();
    }

    /** Tổng quan đội tàu bay của hãng trong một ngày (đọc từ bảng aircraft, fallback về danh sách mẫu nếu trống). */
    @Transactional(readOnly = true)
    public List<AircraftSummary> listAircraft(LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        List<FlightData> allOnDate = repository.findByFlightDateOrderByDepartureTimeAsc(targetDate).stream()
                .filter(f -> !f.isDraft())
                .map(FlightRecord::toData)
                .toList();

        List<AircraftRecord> dbFleet = aircraftRepository.findAllByOrderByCodeAsc();
        if (!dbFleet.isEmpty()) {
            return dbFleet.stream().map(ac -> buildAircraftSummary(
                    ac.getCode(), ac.getAircraftType(), ac.getHomeBase(), ac.getStatus(), allOnDate)).toList();
        }
        return generator.fleet().stream().map(spec -> buildAircraftSummary(
                spec.code(), spec.type(), spec.homeBase(), AircraftRecord.STATUS_ACTIVE, allOnDate)).toList();
    }

    private AircraftSummary buildAircraftSummary(String code, String type, String homeBase,
                                                 String status, List<FlightData> allOnDate) {
        List<FlightData> legs = allOnDate.stream()
                .filter(f -> code.equalsIgnoreCase(f.aircraftCode()))
                .sorted(Comparator.comparing(f -> f.legSequence() == null ? 999 : f.legSequence()))
                .toList();
        int delayed = (int) legs.stream().filter(FlightData::delayed).count();
        FlightData active = pickActiveLeg(legs);
        return new AircraftSummary(
                code, type, homeBase, status,
                legs.size(), delayed,
                active != null ? active.flightNumber() : null,
                active != null ? active.from() + " -> " + active.to() : null,
                active != null ? active.operationPhase() : OperationPhase.SCHEDULED.name(),
                active != null ? active.operationPhaseLabel() : OperationPhase.SCHEDULED.label());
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

        AircraftRecord dbAircraft = aircraftRepository.findByCode(code).orElse(null);
        FlightGenerator.AircraftSpec spec = generator.findAircraft(code);
        if (dbAircraft == null && spec == null && legs.isEmpty()) {
            throw new NotFoundException("Không tìm thấy máy bay " + code);
        }

        String aircraftType = dbAircraft != null ? dbAircraft.getAircraftType()
                : (spec != null ? spec.type()
                : legs.stream().map(FlightData::aircraftType).filter(t -> t != null && !t.isBlank()).findFirst().orElse("Unknown"));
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
        AircraftRecord dbAircraft = aircraftRepository.findByCode(code).orElse(null);
        FlightGenerator.AircraftSpec spec = generator.findAircraft(code);
        if (dbAircraft == null && spec == null && records.isEmpty()) {
            throw new NotFoundException("Không tìm thấy máy bay " + code);
        }

        String aircraftType = dbAircraft != null ? dbAircraft.getAircraftType()
                : (spec != null ? spec.type()
                : records.stream().map(FlightRecord::getAircraftType)
                        .filter(t -> t != null && !t.isBlank()).findFirst().orElse("Unknown"));
        String homeBase = dbAircraft != null ? dbAircraft.getHomeBase() : (spec != null ? spec.homeBase() : "");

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
        for (FlightData leg : legs) {
            String p = leg.operationPhase();
            if ("REFUELING".equals(p) || "BOARDING".equals(p) || "PREPARING_TAKEOFF".equals(p)
                    || "DEPARTING".equals(p) || "IN_FLIGHT".equals(p)) {
                return leg;
            }
        }
        for (FlightData leg : legs) {
            if ("SCHEDULED".equals(leg.operationPhase())) {
                return leg;
            }
        }
        return legs.get(legs.size() - 1);
    }

    /** Admin / Điều hành tạo chuyến bay mới (hỗ trợ DRAFT hoặc PUBLISHED, kiểm tra quay đầu 35p & bảo dưỡng). */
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
        requireFutureDeparture(req.getDepartureTime());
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
        String aircraftType = resolveAircraftType(aircraftCode, req.getAircraftType());
        String gate = normalizeOptionalCode(req.getGate());
        if (gate == null) {
            gate = "G01";
        }
        String publishStatus = normalizePublishStatus(req.getPublishStatus(), FlightRecord.PUBLISH_PUBLISHED);

        validateAircraftSchedule(aircraftCode, flightDate, req.getDepartureTime(), req.getArrivalTime(), null);
        validateAircraftPosition(aircraftCode, flightDate, req.getDepartureTime(), from, to, null);

        FlightData data = new FlightData(
                flightId, number, airline, from, to,
                req.getDepartureTime(), req.getArrivalTime(),
                req.getBaseFare(), "SCHEDULED", null,
                aircraftCode, aircraftType,
                req.getLegSequence() != null ? req.getLegSequence() : 1,
                gate, false, 0,
                OperationPhase.SCHEDULED.name(), OperationPhase.SCHEDULED.label(),
                null, LocalDateTime.now(),
                publishStatus, null, null, null, false,
                OperationPhase.SCHEDULED.nextAllowedPhases().stream().map(Enum::name).toList());
        return repository.save(FlightRecord.from(data, flightDate, "ADMIN")).toData();
    }

    /** Tạo lịch bay định kỳ hàng loạt theo khoảng ngày và thứ trong tuần (bỏ qua ngày xung đột và báo chi tiết). */
    @Transactional
    public BatchCreateResult batchCreateFlights(BatchCreateFlightRequest req) {
        if (req == null) {
            throw new BadRequestException("Thiếu dữ liệu tạo lịch hàng loạt");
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
        if (req.getDateFrom() == null || req.getDateTo() == null) {
            throw new BadRequestException("Cần chọn đầy đủ ngày bắt đầu (dateFrom) và ngày kết thúc (dateTo)");
        }
        if (req.getDateTo().isBefore(req.getDateFrom())) {
            throw new BadRequestException("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu");
        }
        if (req.getDateFrom().isBefore(LocalDate.now())) {
            throw new BadRequestException("Ngày bắt đầu không được ở quá khứ");
        }
        long spanDays = ChronoUnit.DAYS.between(req.getDateFrom(), req.getDateTo()) + 1;
        if (spanDays > MAX_BATCH_DAYS) {
            throw new BadRequestException("Khoảng tạo lịch hàng loạt tối đa " + MAX_BATCH_DAYS + " ngày mỗi lần");
        }
        if (req.getDepartureTimeOfDay() == null || req.getDepartureTimeOfDay().isBlank()) {
            throw new BadRequestException("Cần nhập giờ cất cánh hằng ngày (định dạng HH:mm, VD: 08:30)");
        }
        LocalTime depTimeOfDay;
        try {
            depTimeOfDay = LocalTime.parse(req.getDepartureTimeOfDay().trim(), HHMM);
        } catch (DateTimeParseException e) {
            throw new BadRequestException("Giờ cất cánh không đúng định dạng HH:mm (VD: 08:30)");
        }
        if (req.getDurationMinutes() == null || req.getDurationMinutes() < 20 || req.getDurationMinutes() > 900) {
            throw new BadRequestException("Thời lượng bay phải từ 20 đến 900 phút");
        }
        if (req.getBaseFare() == null || req.getBaseFare() <= 0) {
            throw new BadRequestException("Giá cơ bản phải lớn hơn 0");
        }

        Set<Integer> allowedDays = new HashSet<>();
        if (req.getDaysOfWeek() == null || req.getDaysOfWeek().isEmpty()) {
            for (int d = 1; d <= 7; d++) allowedDays.add(d);
        } else {
            for (Integer d : req.getDaysOfWeek()) {
                if (d == null || d < 1 || d > 7) {
                    throw new BadRequestException("daysOfWeek chỉ chấp nhận giá trị từ 1 (Thứ 2) đến 7 (Chủ nhật)");
                }
                allowedDays.add(d);
            }
        }

        String airline = (req.getAirline() == null || req.getAirline().isBlank())
                ? FlightGenerator.AIRLINE
                : req.getAirline().trim();
        String aircraftCode = normalizeOptionalCode(req.getAircraftCode());
        if (aircraftCode == null) {
            aircraftCode = "VN-A606";
        }
        String aircraftType = resolveAircraftType(aircraftCode, req.getAircraftType());
        String gate = normalizeOptionalCode(req.getGate());
        if (gate == null) {
            gate = "G01";
        }
        String publishStatus = normalizePublishStatus(req.getPublishStatus(), FlightRecord.PUBLISH_DRAFT);

        List<FlightData> created = new ArrayList<>();
        List<BatchConflict> conflicts = new ArrayList<>();
        int totalRequested = 0;

        for (LocalDate d = req.getDateFrom(); !d.isAfter(req.getDateTo()); d = d.plusDays(1)) {
            if (!allowedDays.contains(d.getDayOfWeek().getValue())) {
                continue;
            }
            totalRequested++;
            String flightId = number + "-" + d;
            if (repository.existsByFlightId(flightId)) {
                conflicts.add(new BatchConflict(d, "Chuyến " + number + " ngày " + d + " đã tồn tại"));
                continue;
            }
            LocalDateTime dep = d.atTime(depTimeOfDay);
            LocalDateTime arr = dep.plusMinutes(req.getDurationMinutes());
            try {
                requireFutureDeparture(dep);
                validateAircraftSchedule(aircraftCode, d, dep, arr, null);
                validateAircraftPosition(aircraftCode, d, dep, from, to, null);
            } catch (BadRequestException ex) {
                conflicts.add(new BatchConflict(d, ex.getMessage()));
                continue;
            }

            FlightData data = new FlightData(
                    flightId, number, airline, from, to, dep, arr,
                    req.getBaseFare(), "SCHEDULED", null,
                    aircraftCode, aircraftType,
                    req.getLegSequence() != null ? req.getLegSequence() : 1,
                    gate, false, 0,
                    OperationPhase.SCHEDULED.name(), OperationPhase.SCHEDULED.label(),
                    null, LocalDateTime.now(),
                    publishStatus, null, null, null, false,
                    OperationPhase.SCHEDULED.nextAllowedPhases().stream().map(Enum::name).toList());
            created.add(repository.save(FlightRecord.from(data, d, "ADMIN")).toData());
        }

        if (totalRequested == 0) {
            throw new BadRequestException("Không có ngày nào trong khoảng thời gian đã chọn khớp với thứ trong tuần");
        }
        return new BatchCreateResult(totalRequested, publishStatus, created, conflicts);
    }

    /** Phát hành chuyến nháp (DRAFT -> PUBLISHED) để bắt đầu mở bán lên Sàn. */
    @Transactional
    public FlightData publishFlight(String flightNumber, LocalDate date) {
        FlightRecord current = findRecord(flightNumber, date);
        if (!current.isDraft()) {
            throw new BadRequestException("Chuyến " + current.getFlightId() + " đã được phát hành (PUBLISHED) trước đó");
        }
        requireFutureDeparture(current.getDepartureTime());
        validateAircraftSchedule(current.getAircraftCode(), current.getFlightDate(),
                current.getDepartureTime(), current.getArrivalTime(), current.getFlightId());
        current.setPublishStatus(FlightRecord.PUBLISH_PUBLISHED);
        current.setUpdatedAt(LocalDateTime.now());
        return repository.save(current).toData();
    }

    /** Xóa chuyến bay: CHỈ cho phép khi ở trạng thái DRAFT; chuyến PUBLISHED phải dùng Hủy chuyến. */
    @Transactional
    public FlightData deleteDraftFlight(String flightNumber, LocalDate date) {
        FlightRecord current = findRecord(flightNumber, date);
        if (!current.isDraft()) {
            throw new BadRequestException("Không thể xóa chuyến bay đã phát hành (PUBLISHED). "
                    + "Hãy dùng chức năng Hủy chuyến để giữ lịch sử vận hành và báo sang Sàn bán vé.");
        }
        FlightData snapshot = current.toData();
        repository.delete(current);
        return snapshot;
    }

    /** Admin / Điều hành sửa giờ bay, giá cơ bản và thông tin máy bay/cổng (có kiểm tra quay đầu 35p & bảo dưỡng). */
    @Transactional
    public FlightData updateFlight(String flightNumber, LocalDate date, UpdateFlightRequest req) {
        if (req == null) {
            throw new BadRequestException("Thiếu dữ liệu cập nhật");
        }
        FlightRecord current = findRecord(flightNumber, date);
        if ("CANCELLED".equals(current.getStatus())) {
            throw new BadRequestException("Chuyến đã bị hủy, không thể chỉnh sửa");
        }
        if (current.isFlightClosed()) {
            throw new BadRequestException("Chuyến bay đã chốt sổ (Closed), không thể chỉnh sửa");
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

        String nextAircraft = (req.getAircraftCode() != null && !req.getAircraftCode().isBlank())
                ? req.getAircraftCode().trim().toUpperCase()
                : current.getAircraftCode();

        // Kiểm tra xung đột lịch quay đầu & trạng thái tàu bay nếu giờ bay hoặc tàu bay thay đổi
        boolean scheduleChanged = !dep.equals(current.getDepartureTime())
                || !arr.equals(current.getArrivalTime())
                || (nextAircraft != null && !nextAircraft.equalsIgnoreCase(current.getAircraftCode()));
        if (!dep.equals(current.getDepartureTime())) {
            requireFutureDeparture(dep);
        }
        if (scheduleChanged && nextAircraft != null) {
            validateAircraftSchedule(nextAircraft, current.getFlightDate(), dep, arr, current.getFlightId());
        }

        // Đổi tàu qua "Sửa chuyến" cũng phải đủ chỗ cho vé đã bán, giống chức năng Đổi tàu bay
        if (nextAircraft != null && !nextAircraft.equalsIgnoreCase(current.getAircraftCode())) {
            AircraftRecord replacement = aircraftRepository.findByCode(nextAircraft)
                    .orElseThrow(() -> new BadRequestException("Không tìm thấy tàu bay " + nextAircraft + " trong đội tàu bay"));
            validateSwapCapacity(current, replacement);
            validateAircraftPosition(nextAircraft, current.getFlightDate(), dep,
                    current.getDepartureAirport(), current.getArrivalAirport(), current.getFlightId());
        }

        // Đổi giờ làm đảo thứ tự các chặng trong ngày: tàu phải vẫn đứng đúng sân bay
        if (nextAircraft != null && nextAircraft.equalsIgnoreCase(current.getAircraftCode())
                && legOrderChanges(current, dep)) {
            validateAircraftPosition(nextAircraft, current.getFlightDate(), dep,
                    current.getDepartureAirport(), current.getArrivalAirport(), current.getFlightId());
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
            current.setAircraftCode(nextAircraft);
            if (req.getAircraftType() == null || req.getAircraftType().isBlank()) {
                current.setAircraftType(resolveAircraftType(nextAircraft, null));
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
        syncTicketTimes(current);
        return repository.save(current).toData();
    }

    /** Đổi tàu bay khẩn cấp (Aircraft Swap) khi tàu cũ gặp AOG/bảo dưỡng/trễ quay đầu. */
    @Transactional
    public SwapAircraftResult swapAircraft(String flightNumber, LocalDate date, SwapAircraftRequest req) {
        if (req == null || req.getNewAircraftCode() == null || req.getNewAircraftCode().isBlank()) {
            throw new BadRequestException("Cần chọn mã tàu bay thay thế (newAircraftCode)");
        }
        FlightRecord current = findRecord(flightNumber, date);
        if ("CANCELLED".equalsIgnoreCase(current.getStatus())) {
            throw new BadRequestException("Chuyến bay đã bị hủy, không thể đổi tàu bay");
        }
        if (current.isFlightClosed()) {
            throw new BadRequestException("Chuyến bay đã chốt chuyến, không thể đổi tàu bay");
        }
        String phase = current.resolveOperationPhase();
        if ("DEPARTING".equals(phase) || "IN_FLIGHT".equals(phase) || "LANDED".equals(phase)) {
            throw new BadRequestException("Chuyến bay đang ở tiến trình " + OperationPhase.labelOf(phase)
                    + ", không thể đổi tàu bay");
        }

        String newCode = req.getNewAircraftCode().trim().toUpperCase();
        String oldCode = current.getAircraftCode();
        if (newCode.equalsIgnoreCase(oldCode)) {
            throw new BadRequestException("Tàu bay mới trùng với tàu bay đang phân bổ (" + oldCode + ")");
        }

        AircraftRecord newAircraft = aircraftRepository.findByCode(newCode)
                .orElseThrow(() -> new BadRequestException("Không tìm thấy tàu bay " + newCode + " trong đội tàu bay"));
        validateAircraftSchedule(newCode, current.getFlightDate(),
                current.getDepartureTime(), current.getArrivalTime(), current.getFlightId());
        validateSwapCapacity(current, newAircraft);
        validateAircraftPosition(newCode, current.getFlightDate(), current.getDepartureTime(),
                current.getDepartureAirport(), current.getArrivalAirport(), current.getFlightId());

        current.setAircraftCode(newCode);
        current.setAircraftType(resolveAircraftType(newCode, null));
        String swapNote = "Đổi tàu bay " + (oldCode != null ? oldCode : "N/A") + " → " + newCode
                + (req.getReason() != null && !req.getReason().isBlank() ? " (" + req.getReason().trim() + ")" : "");
        current.setOperationNote(cut(swapNote, 255));
        LocalDateTime now = LocalDateTime.now();
        current.setOperationUpdatedAt(now);
        current.setUpdatedAt(now);
        FlightData saved = repository.save(current).toData();
        return new SwapAircraftResult(saved, oldCode);
    }

    // Tàu bay thay thế phải đủ ghế cho số vé đã bán ở từng khoang (thương gia / phổ thông),
    // nếu không sẽ có khách đã mua vé mà không còn chỗ trên tàu mới.
    // Hồ sơ check-in giữ bản sao giờ bay: đổi giờ / hoãn / khôi phục thì cập nhật theo chuyến
    private void syncTicketTimes(FlightRecord flight) {
        List<CheckInRecord> tickets = checkInRepository.findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(
                flight.getFlightNumber(), flight.getFlightDate());
        tickets.forEach(t -> {
            t.setDepartureTime(flight.getDepartureTime());
            if (t.getBoardingTime() != null) {
                t.setBoardingTime(flight.getDepartureTime().minusMinutes(40)); // cùng mốc với CheckInService lúc check-in
            }
        });
        checkInRepository.saveAll(tickets);
    }

    private void validateSwapCapacity(FlightRecord flight, AircraftRecord newAircraft) {
        List<CheckInRecord> tickets = checkInRepository.findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(
                flight.getFlightNumber(), flight.getFlightDate());
        long businessSold = 0;
        long economySold = 0;
        for (CheckInRecord t : tickets) {
            if (!"ACTIVE".equals(t.getTicketStatus()) || !t.occupiesSeat()) continue;
            if ("business".equalsIgnoreCase(t.getFareClass())) {
                businessSold++;
            } else {
                economySold++;
            }
        }
        if (businessSold > newAircraft.getBusinessSeats() || economySold > newAircraft.getEconomySeats()) {
            throw new BadRequestException("Tàu bay " + newAircraft.getCode() + " không đủ chỗ: đã bán "
                    + businessSold + " vé thương gia / " + economySold + " vé phổ thông, tàu mới chỉ có "
                    + newAircraft.getBusinessSeats() + " / " + newAircraft.getEconomySeats() + " ghế");
        }
    }

    /**
     * Admin / Điều hành đổi trạng thái chuyến (hoãn kèm mã nguyên nhân + phát hiện/dời dây chuyền quay đầu, hủy, khôi phục).
     */
    @Transactional
    public StatusChangeResult changeStatus(String flightNumber, LocalDate date, StatusRequest request) {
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
        String delayCode = null;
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
            if (request.getDelayCode() != null && !request.getDelayCode().isBlank()) {
                delayCode = request.getDelayCode().trim().toUpperCase();
                if (!DELAY_CODES.contains(delayCode)) {
                    throw new BadRequestException("Mã lý do hoãn phải là: WEATHER, TECHNICAL, ATC, ROTATIONAL hoặc OPERATIONAL");
                }
            } else {
                delayCode = "OPERATIONAL";
            }
            if (reason == null || reason.isBlank()) {
                reason = "Hãng thông báo hoãn chuyến (" + delayCode + ")";
            }
        } else if ("CANCELLED".equals(target)) {
            dep = current.getDepartureTime();
            delayMins = current.getDelayMinutes();
            delayCode = current.getDelayCode();
            if (reason == null || reason.isBlank()) {
                reason = "Hãng hủy chuyến";
            }
            current.setOperationPhase(OperationPhase.CANCELLED.name());
            current.setOperationManual(true);
            current.setOperationUpdatedAt(LocalDateTime.now());
        } else {
            reason = null;   // SCHEDULED: khôi phục đúng giờ gốc
            delayCode = null;
            delayMins = 0;
        }

        // Hoãn / khôi phục đúng giờ gốc đều không được đẩy giờ bay về quá khứ
        if (!"CANCELLED".equals(target)) {
            requireFutureDeparture(dep);
        }

        LocalDateTime newArr = dep.plus(duration);
        current.setStatus(target);
        current.setStatusReason(cut(reason, 255));
        current.setDelayCode(delayCode);
        current.setDepartureTime(dep);
        current.setArrivalTime(newArr);
        current.setDelayMinutes(delayMins);
        current.setUpdatedAt(LocalDateTime.now());
        syncTicketTimes(current);
        FlightData savedMain = repository.save(current).toData();

        // Phát hiện (và tùy chọn tự động dời) các chặng sau cùng tàu bay bị vi phạm thời gian quay đầu 35 phút
        List<FlightData> affectedLegs = new ArrayList<>();
        boolean cascade = Boolean.TRUE.equals(request.getCascadeDelay());
        if ("DELAYED".equals(target) && current.getAircraftCode() != null) {
            List<FlightRecord> sameDayLegs = repository
                    .findByAircraftCodeAndFlightDateOrderByLegSequenceAscDepartureTimeAsc(
                            current.getAircraftCode(), current.getFlightDate())
                    .stream()
                    .filter(f -> !f.getFlightId().equals(current.getFlightId()))
                    .filter(f -> !"CANCELLED".equalsIgnoreCase(f.getStatus()))
                    .filter(f -> !f.getOriginalDepartureTime().isBefore(current.getOriginalDepartureTime()))
                    .sorted(Comparator.comparing(FlightRecord::getDepartureTime))
                    .toList();

            LocalDateTime prevArrival = newArr;
            for (FlightRecord leg : sameDayLegs) {
                LocalDateTime earliestNextDep = prevArrival.plusMinutes(MIN_TURNAROUND_MINUTES);
                if (leg.getDepartureTime().isBefore(earliestNextDep)) {
                    Duration legDur = Duration.between(leg.getDepartureTime(), leg.getArrivalTime());
                    if (cascade) {
                        leg.setStatus("DELAYED");
                        leg.setDelayCode("ROTATIONAL");
                        leg.setStatusReason(cut("Chờ tàu bay " + current.getAircraftCode()
                                + " từ chặng trước " + current.getFlightNumber() + " quay đầu", 255));
                        leg.setDepartureTime(earliestNextDep);
                        leg.setArrivalTime(earliestNextDep.plus(legDur));
                        leg.setDelayMinutes((int) Math.max(0,
                                Duration.between(leg.getOriginalDepartureTime(), earliestNextDep).toMinutes()));
                        leg.setUpdatedAt(LocalDateTime.now());
                        syncTicketTimes(leg);
                        affectedLegs.add(repository.save(leg).toData());
                        prevArrival = leg.getArrivalTime();
                    } else {
                        affectedLegs.add(leg.toData());
                        prevArrival = earliestNextDep.plus(legDur);
                    }
                } else {
                    prevArrival = leg.getArrivalTime();
                }
            }
        }

        return new StatusChangeResult(savedMain, affectedLegs, cascade && !affectedLegs.isEmpty());
    }

    /**
     * Điều hành bay cập nhật tiến trình khai thác thực tế (tuân thủ State Machine tuần tự + tự ghi nhận ATD/ATA).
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
        OperationPhase currentPhase = OperationPhase.parse(current.resolveOperationPhase());
        OperationPhase nextPhase = OperationPhase.parse(req.getOperationPhase());
        OperationPhase.validateTransition(currentPhase, nextPhase);
        if (nextPhase != currentPhase) {
            validatePhaseTime(nextPhase, current);
        }

        LocalDateTime now = LocalDateTime.now();
        current.setOperationPhase(nextPhase.name());
        current.setOperationManual(true);

        // Tự động ghi nhận giờ thực tế cất cánh (ATD) và hạ cánh (ATA)
        if ((nextPhase == OperationPhase.DEPARTING || nextPhase == OperationPhase.IN_FLIGHT)
                && current.getActualDepartureTime() == null) {
            current.setActualDepartureTime(now);
        }
        if (nextPhase == OperationPhase.LANDED && current.getActualArrivalTime() == null) {
            current.setActualArrivalTime(now);
        }

        if (req.getGate() != null && !req.getGate().isBlank()) {
            current.setGate(req.getGate().trim().toUpperCase());
        }
        if (req.getNote() != null) {
            current.setOperationNote(cut(req.getNote().trim(), 255));
        }
        current.setOperationUpdatedAt(now);
        current.setUpdatedAt(now);
        return repository.save(current).toData();
    }

    private void requireFutureDeparture(LocalDateTime departure) {
        if (!departure.isAfter(LocalDateTime.now())) {
            throw new BadRequestException("Giờ cất cánh đã trôi qua, không thể tạo / xếp lịch chuyến này");
        }
    }

    // Mỗi tiến trình chỉ được ghi nhận từ một mốc hợp lý quanh giờ bay, không đánh dấu trước hàng tuần
    private void validatePhaseTime(OperationPhase phase, FlightRecord flight) {
        LocalDateTime earliest = switch (phase) {
            case REFUELING -> flight.getDepartureTime().minusHours(3);
            case BOARDING -> flight.getDepartureTime().minusMinutes(60);
            case PREPARING_TAKEOFF -> flight.getDepartureTime().minusMinutes(45);
            case DEPARTING -> flight.getDepartureTime().minusMinutes(15);
            case IN_FLIGHT -> flight.getDepartureTime();
            case LANDED -> flight.getArrivalTime().minusMinutes(30);
            default -> null;
        };
        if (earliest != null && LocalDateTime.now().isBefore(earliest)) {
            throw new BadRequestException("Chưa đến giờ: \"" + phase.label() + "\" chỉ cập nhật được từ "
                    + earliest.format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy")));
        }
    }

    private boolean legOrderChanges(FlightRecord flight, LocalDateTime newDeparture) {
        return repository.findByAircraftCodeAndFlightDateOrderByLegSequenceAscDepartureTimeAsc(
                        flight.getAircraftCode(), flight.getFlightDate()).stream()
                .filter(f -> !"CANCELLED".equalsIgnoreCase(f.getStatus()))
                .filter(f -> !f.getFlightId().equals(flight.getFlightId()))
                .anyMatch(f -> f.getDepartureTime().isBefore(flight.getDepartureTime())
                        != f.getDepartureTime().isBefore(newDeparture));
    }

    // Tàu không tự "nhảy" sân bay: trong cùng ngày bay, chặng liền trước phải đến đúng nơi chặng này đi,
    // chặng liền sau phải đi từ nơi chặng này đến. Chỉ xét trong ngày để lịch một chiều hằng ngày vẫn tạo được.
    private void validateAircraftPosition(String aircraftCode, LocalDate flightDate, LocalDateTime dep,
                                          String from, String to, String excludeFlightId) {
        List<FlightRecord> legs = repository
                .findByAircraftCodeAndFlightDateOrderByLegSequenceAscDepartureTimeAsc(aircraftCode, flightDate)
                .stream()
                .filter(f -> !"CANCELLED".equalsIgnoreCase(f.getStatus()))
                .filter(f -> !f.getFlightId().equals(excludeFlightId))
                .sorted(Comparator.comparing(FlightRecord::getDepartureTime))
                .toList();
        FlightRecord previous = legs.stream().filter(f -> f.getDepartureTime().isBefore(dep))
                .reduce((a, b) -> b).orElse(null);
        FlightRecord next = legs.stream().filter(f -> !f.getDepartureTime().isBefore(dep))
                .findFirst().orElse(null);
        if (previous != null && !previous.getArrivalAirport().equals(from)) {
            throw new BadRequestException("Tàu " + aircraftCode + " đang ở " + previous.getArrivalAirport()
                    + " sau chuyến " + previous.getFlightNumber() + ", không thể khởi hành từ " + from);
        }
        if (next != null && !next.getDepartureAirport().equals(to)) {
            throw new BadRequestException("Chuyến kế tiếp " + next.getFlightNumber() + " của tàu " + aircraftCode
                    + " đi từ " + next.getDepartureAirport() + ", chặng này không thể kết thúc ở " + to);
        }
    }

    /** Kiểm tra tàu bay không AOG/bảo dưỡng và không trùng lịch quay đầu 35 phút với các chặng khác. */
    private void validateAircraftSchedule(String aircraftCode, LocalDate flightDate,
                                          LocalDateTime dep, LocalDateTime arr, String excludeFlightId) {
        fleetService.validateAircraftAssignable(aircraftCode, dep, arr);

        List<FlightRecord> nearby = repository
                .findByAircraftCodeAndFlightDateBetweenOrderByFlightDateAscLegSequenceAscDepartureTimeAsc(
                        aircraftCode, flightDate.minusDays(1), flightDate.plusDays(1));
        for (FlightRecord other : nearby) {
            if ("CANCELLED".equalsIgnoreCase(other.getStatus())) continue;
            if (excludeFlightId != null && excludeFlightId.equals(other.getFlightId())) continue;

            boolean conflict = dep.isBefore(other.getArrivalTime().plusMinutes(MIN_TURNAROUND_MINUTES))
                    && arr.plusMinutes(MIN_TURNAROUND_MINUTES).isAfter(other.getDepartureTime());
            if (conflict) {
                throw new BadRequestException("Xung đột lịch quay đầu tàu bay " + aircraftCode
                        + " với chuyến " + other.getFlightNumber() + " ("
                        + other.getDepartureTime().toLocalTime().format(HHMM) + "–"
                        + other.getArrivalTime().toLocalTime().format(HHMM)
                        + " ngày " + other.getFlightDate()
                        + ", cần tối thiểu " + MIN_TURNAROUND_MINUTES + " phút quay đầu)");
            }
        }
    }

    private String resolveAircraftType(String aircraftCode, String explicitType) {
        if (explicitType != null && !explicitType.isBlank()) {
            return explicitType.trim();
        }
        AircraftRecord dbAc = aircraftRepository.findByCode(aircraftCode).orElse(null);
        if (dbAc != null) {
            return dbAc.getAircraftType();
        }
        FlightGenerator.AircraftSpec spec = generator.findAircraft(aircraftCode);
        return spec != null ? spec.type() : "Airbus A321neo";
    }

    private String normalizePublishStatus(String raw, String defaultVal) {
        if (raw == null || raw.isBlank()) {
            return defaultVal;
        }
        String norm = raw.trim().toUpperCase();
        if (!PUBLISH_STATUSES.contains(norm)) {
            throw new BadRequestException("Trạng thái phát hành chỉ chấp nhận DRAFT hoặc PUBLISHED");
        }
        return norm;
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
