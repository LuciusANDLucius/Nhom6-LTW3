package com.example.airlineapi.service;

import com.example.airlineapi.dto.CheckInLookupResponse;
import com.example.airlineapi.dto.CheckInRequest;
import com.example.airlineapi.dto.CheckInTicketDTO;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.exception.NotFoundException;
import com.example.airlineapi.model.CheckInRecord;
import com.example.airlineapi.model.FlightRecord;
import com.example.airlineapi.repository.CheckInRepository;
import com.example.airlineapi.repository.FlightRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Nghiệp vụ làm thủ tục Check-in thuộc hệ thống HÃNG BAY (không thuộc sàn bán vé):
 * - Đồng bộ dữ liệu vé đã thanh toán / đổi chuyến / hủy từ sàn qua RabbitMQ vào bảng airline_checkins.
 * - Hành khách tự tra cứu & check-in trực tuyến (/v1/checkin/**) trong cửa sổ 24 giờ -> 45 phút trước giờ bay.
 * - Nhân viên quầy check-in của hãng (CHECKIN_STAFF / AIRLINE_ADMIN) làm thủ tục quầy, cấp thẻ lên máy bay, xác nhận lên tàu bay.
 */
@Service
public class CheckInService {
    private static final Logger log = LoggerFactory.getLogger(CheckInService.class);
    private static final long ONLINE_OPEN_HOURS_BEFORE = 24;
    private static final long ONLINE_CLOSE_MINUTES_BEFORE = 45;
    private static final long COUNTER_CLOSE_MINUTES_BEFORE = 20;

    private final CheckInRepository repository;
    private final FlightRepository flightRepository;
    private final AirlineSeatService seatService;
    private final AuditLogService audit;

    public CheckInService(CheckInRepository repository, FlightRepository flightRepository,
                          AirlineSeatService seatService, AuditLogService audit) {
        this.repository = repository;
        this.flightRepository = flightRepository;
        this.seatService = seatService;
        this.audit = audit;
    }

    /** Đồng bộ vé từ booking-service (RabbitMQ) sang hệ thống check-in của hãng bay. */
    @Transactional
    @SuppressWarnings("unchecked")
    public void syncFromBookingEvent(Map<String, Object> event) {
        String action = str(event.get("action"));
        String bookingCode = str(event.get("bookingCode"));
        if (action == null || bookingCode == null) {
            log.warn("Bỏ qua sự kiện đồng bộ check-in thiếu action hoặc bookingCode: {}", event);
            return;
        }
        String code = bookingCode.toUpperCase();
        LocalDateTime now = LocalDateTime.now();

        if ("TICKET_CANCELLED".equalsIgnoreCase(action)) {
            List<CheckInRecord> existing = repository.findByBookingCodeOrderByIdAsc(code);
            for (CheckInRecord r : existing) {
                r.setTicketStatus("CANCELLED");
                r.setUpdatedAt(now);
            }
            repository.saveAll(existing);
            log.info("Đã đồng bộ hủy vé {} sang hệ thống check-in hãng ({} hành khách)", code, existing.size());
            return;
        }

        String flightNumber = str(event.get("flightNumber"));
        String depCode = str(event.get("departureCode"));
        String arrCode = str(event.get("arrivalCode"));
        String depTimeStr = str(event.get("departureTime"));
        String fareClass = str(event.get("fareClass"));
        Object rawPassengers = event.get("passengers");
        if (flightNumber == null || depCode == null || arrCode == null || depTimeStr == null
                || !(rawPassengers instanceof List<?> passengerList)) {
            log.warn("Sự kiện đồng bộ check-in thiếu thông tin chuyến/hành khách: {}", event);
            return;
        }

        LocalDateTime depTime = LocalDateTime.parse(depTimeStr);
        LocalDate flightDate = depTime.toLocalDate();
        String flightId = str(event.get("flightId"));
        if (flightId == null) {
            flightId = flightNumber.toUpperCase() + "-" + flightDate;
        }

        String gate = resolveGate(flightId, flightNumber, flightDate);
        boolean isExchange = "TICKET_EXCHANGED".equalsIgnoreCase(action);

        for (Object item : passengerList) {
            if (!(item instanceof Map<?, ?> rawMap)) continue;
            Map<String, Object> p = (Map<String, Object>) rawMap;
            String fullName = str(p.get("fullName"));
            String idNumber = str(p.get("idNumber"));
            String seatNumber = str(p.get("seatNumber"));
            if (fullName == null || idNumber == null) continue;

            CheckInRecord rec = repository.findByBookingCodeAndIdNumber(code, idNumber)
                    .orElseGet(CheckInRecord::new);
            if (rec.getCreatedAt() == null) {
                rec.setCreatedAt(now);
            }
            rec.setBookingCode(code);
            rec.setPassengerName(fullName);
            rec.setIdNumber(idNumber);
            rec.setFlightId(flightId);
            rec.setFlightNumber(flightNumber.toUpperCase());
            rec.setFlightDate(flightDate);
            rec.setDepartureAirport(depCode.toUpperCase());
            rec.setArrivalAirport(arrCode.toUpperCase());
            rec.setDepartureTime(depTime);
            rec.setSeatNumber(seatNumber != null ? seatNumber.toUpperCase() : null);
            rec.setFareClass(fareClass);
            rec.setTicketStatus("ACTIVE");
            rec.setGate(gate);

            if (isExchange || rec.getCheckinStatus() == null) {
                // Đổi sang chuyến mới phải làm thủ tục check-in lại để nhận thẻ lên máy bay mới
                rec.setCheckinStatus("NOT_CHECKED_IN");
                rec.setBoardingPassCode(null);
                rec.setSequenceNumber(null);
                rec.setBoardingTime(null);
                rec.setCheckinChannel(null);
                rec.setCheckedInBy(null);
                rec.setCheckedInAt(null);
                rec.setBoardedAt(null);
            }
            rec.setUpdatedAt(now);
            repository.save(rec);
        }
        log.info("Đã đồng bộ vé {} [{}] chuyến {} ngày {} sang hệ thống check-in hãng",
                code, action, flightNumber, flightDate);
    }

    /** Hành khách tra cứu vé trên trang Check-in của hãng bằng mã đặt chỗ và họ/tên. */
    @Transactional(readOnly = true)
    public CheckInLookupResponse lookupForPassenger(String bookingCode, String lastName) {
        List<CheckInRecord> records = findAndVerifyForPassenger(bookingCode, lastName);
        CheckInRecord first = records.get(0);
        FlightRecord liveFlight = findLiveFlight(first);
        FlightData flightData = liveFlight != null ? liveFlight.toData() : null;

        Eligibility eligibility = evaluateEligibility(records, liveFlight, true);
        return new CheckInLookupResponse(
                first.getBookingCode(),
                eligibility.eligible(),
                eligibility.message(),
                flightData,
                records.stream().map(CheckInTicketDTO::of).toList());
    }

    /** Hành khách tự làm thủ tục Online Check-in trên hệ thống hãng và nhận thẻ lên máy bay. */
    @Transactional
    public List<CheckInTicketDTO> onlineCheckIn(CheckInRequest req) {
        if (req == null) {
            throw new BadRequestException("Thiếu thông tin làm thủ tục check-in");
        }
        List<CheckInRecord> records = findAndVerifyForPassenger(req.getBookingCode(), req.getLastName());
        FlightRecord liveFlight = findLiveFlight(records.get(0));
        Eligibility eligibility = evaluateEligibility(records, liveFlight, true);
        if (!eligibility.eligible()) {
            throw new BadRequestException(eligibility.message());
        }

        List<CheckInRecord> targets = selectTargets(records, req.getCheckinRecordId(), req.getIdNumber());
        int baggage = req.getCheckedBaggageCount() == null ? 0 : Math.max(0, req.getCheckedBaggageCount());

        List<CheckInTicketDTO> result = new ArrayList<>();
        for (CheckInRecord rec : targets) {
            if ("CHECKED_IN".equals(rec.getCheckinStatus()) || "BOARDED".equals(rec.getCheckinStatus())) {
                result.add(CheckInTicketDTO.of(rec));
                continue;
            }
            performCheckIn(rec, liveFlight, baggage, req.getSeatNumber(), "ONLINE", "PASSENGER");
            result.add(CheckInTicketDTO.of(rec));
        }
        return result;
    }

    /** Lấy danh sách thẻ lên máy bay (boarding pass) đã check-in của một mã đặt chỗ. */
    @Transactional(readOnly = true)
    public List<CheckInTicketDTO> getBoardingPasses(String bookingCode, String lastName) {
        List<CheckInRecord> records = findAndVerifyForPassenger(bookingCode, lastName);
        List<CheckInTicketDTO> passes = records.stream()
                .filter(r -> "CHECKED_IN".equals(r.getCheckinStatus()) || "BOARDED".equals(r.getCheckinStatus()))
                .map(CheckInTicketDTO::of)
                .toList();
        if (passes.isEmpty()) {
            throw new BadRequestException("Mã đặt chỗ " + bookingCode.trim().toUpperCase()
                    + " chưa hoàn tất thủ tục check-in");
        }
        return passes;
    }

    /** Nhân viên check-in hãng xem manifest danh sách hành khách theo chuyến hoặc theo mã đặt chỗ. */
    @Transactional(readOnly = true)
    public List<CheckInTicketDTO> listForStaff(String flightNumber, LocalDate date, String bookingCode) {
        if (bookingCode != null && !bookingCode.isBlank()) {
            return repository.findByBookingCodeOrderByIdAsc(bookingCode.trim().toUpperCase())
                    .stream().map(CheckInTicketDTO::of).toList();
        }
        if (flightNumber == null || flightNumber.isBlank()) {
            throw new BadRequestException("Cần truyền flightNumber (và date) hoặc bookingCode");
        }
        LocalDate targetDate = date != null ? date : LocalDate.now();
        return repository.findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(
                        flightNumber.trim().toUpperCase(), targetDate)
                .stream().map(CheckInTicketDTO::of).toList();
    }

    /** Nhân viên quầy hãng làm thủ tục check-in tại quầy (cho phép tới sát giờ 20 phút trước cất cánh). */
    @Transactional
    public List<CheckInTicketDTO> counterCheckIn(CheckInRequest req, String actor) {
        if (req == null || req.getBookingCode() == null || req.getBookingCode().isBlank()) {
            throw new BadRequestException("Cần nhập mã đặt chỗ (bookingCode)");
        }
        String code = req.getBookingCode().trim().toUpperCase();
        List<CheckInRecord> records = repository.findByBookingCodeOrderByIdAsc(code);
        if (records.isEmpty()) {
            throw new NotFoundException("Không tìm thấy vé với mã đặt chỗ " + code + " trên hệ thống hãng");
        }
        FlightRecord liveFlight = findLiveFlight(records.get(0));
        Eligibility eligibility = evaluateEligibility(records, liveFlight, false);
        if (!eligibility.eligible()) {
            throw new BadRequestException(eligibility.message());
        }

        List<CheckInRecord> targets = selectTargets(records, req.getCheckinRecordId(), req.getIdNumber());
        int baggage = req.getCheckedBaggageCount() == null ? 0 : Math.max(0, req.getCheckedBaggageCount());

        List<CheckInTicketDTO> result = new ArrayList<>();
        for (CheckInRecord rec : targets) {
            if ("NOT_CHECKED_IN".equals(rec.getCheckinStatus())) {
                performCheckIn(rec, liveFlight, baggage, req.getSeatNumber(), "COUNTER", actor);
                audit.record(actor, "COUNTER_CHECKIN", rec.getBookingCode() + "/" + rec.getSeatNumber(),
                        "Check-in tại quầy cho " + rec.getPassengerName() + " chuyến " + rec.getFlightNumber()
                                + ", ghế " + rec.getSeatNumber() + ", hành lý: " + baggage + " kiện, thẻ: " + rec.getBoardingPassCode());
            }
            result.add(CheckInTicketDTO.of(rec));
        }
        return result;
    }

    /** Nhân viên cửa khởi hành xác nhận hành khách đã lên máy bay (BOARDED). */
    @Transactional
    public CheckInTicketDTO markBoarded(Long id, String actor) {
        CheckInRecord rec = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy hồ sơ check-in id = " + id));
        if (!"ACTIVE".equals(rec.getTicketStatus())) {
            throw new BadRequestException("Vé đã bị hủy, không thể lên máy bay");
        }
        if ("BOARDED".equals(rec.getCheckinStatus())) {
            throw new BadRequestException("Hành khách đã xác nhận lên máy bay trước đó");
        }
        if (!"CHECKED_IN".equals(rec.getCheckinStatus())) {
            throw new BadRequestException("Hành khách chưa làm thủ tục check-in");
        }
        LocalDateTime now = LocalDateTime.now();
        rec.setCheckinStatus("BOARDED");
        rec.setBoardedAt(now);
        rec.setUpdatedAt(now);
        repository.save(rec);
        audit.record(actor, "BOARD_PASSENGER", rec.getBookingCode() + "/" + rec.getSeatNumber(),
                "Xác nhận lên máy bay: " + rec.getPassengerName() + " (" + rec.getFlightNumber() + ")");
        return CheckInTicketDTO.of(rec);
    }

    /** Nhân viên hủy check-in khi hành khách cần đổi ghế/chuyến trước khi lên máy bay. */
    @Transactional
    public CheckInTicketDTO cancelCheckIn(Long id, String actor) {
        CheckInRecord rec = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy hồ sơ check-in id = " + id));
        if ("BOARDED".equals(rec.getCheckinStatus())) {
            throw new BadRequestException("Hành khách đã lên máy bay, không thể hủy check-in");
        }
        if ("NOT_CHECKED_IN".equals(rec.getCheckinStatus())) {
            throw new BadRequestException("Hành khách chưa check-in");
        }
        rec.setCheckinStatus("NOT_CHECKED_IN");
        rec.setBoardingPassCode(null);
        rec.setSequenceNumber(null);
        rec.setBoardingTime(null);
        rec.setCheckinChannel(null);
        rec.setCheckedInBy(null);
        rec.setCheckedInAt(null);
        rec.setUpdatedAt(LocalDateTime.now());
        repository.save(rec);
        audit.record(actor, "CANCEL_CHECKIN", rec.getBookingCode() + "/" + rec.getSeatNumber(),
                "Hủy check-in cho " + rec.getPassengerName() + " (" + rec.getFlightNumber() + ")");
        return CheckInTicketDTO.of(rec);
    }

    private void performCheckIn(CheckInRecord rec, FlightRecord liveFlight, int baggageCount,
                                String requestedSeatNumber, String channel, String actor) {
        // Nếu vé chưa chọn ghế lúc đặt thì chọn theo yêu cầu (hoặc tự gán ghế trống đúng hạng) và đồng bộ sang Sàn
        if (rec.getSeatNumber() == null || rec.getSeatNumber().isBlank()) {
            String assigned = seatService.assignSeatForCheckIn(
                    rec.getFlightNumber(), rec.getFlightDate(), requestedSeatNumber, rec.getFareClass(), actor);
            rec.setSeatNumber(assigned);
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime effectiveDep = liveFlight != null ? liveFlight.getDepartureTime() : rec.getDepartureTime();
        String gate = (liveFlight != null && liveFlight.getGate() != null) ? liveFlight.getGate() : rec.getGate();
        if (gate == null || gate.isBlank()) {
            gate = "G01";
        }

        long checkedCount = repository.countByFlightNumberAndFlightDateAndCheckinStatusIn(
                rec.getFlightNumber(), rec.getFlightDate(), List.of("CHECKED_IN", "BOARDED"));
        int seq = (int) checkedCount + 1;
        String bpCode = String.format("BP-%s-%s-%03d", rec.getFlightNumber(), rec.getBookingCode(), seq);

        rec.setDepartureTime(effectiveDep);
        rec.setGate(gate);
        rec.setBoardingTime(effectiveDep.minusMinutes(40));
        rec.setSequenceNumber(seq);
        rec.setBoardingPassCode(bpCode);
        rec.setCheckedBaggageCount(baggageCount);
        rec.setCheckinStatus("CHECKED_IN");
        rec.setCheckinChannel(channel);
        rec.setCheckedInBy(actor != null ? actor : "PASSENGER");
        rec.setCheckedInAt(now);
        rec.setUpdatedAt(now);
        repository.save(rec);
    }

    private List<CheckInRecord> findAndVerifyForPassenger(String bookingCode, String lastName) {
        if (bookingCode == null || bookingCode.isBlank()) {
            throw new BadRequestException("Vui lòng nhập mã đặt chỗ (bookingCode)");
        }
        String code = bookingCode.trim().toUpperCase();
        List<CheckInRecord> records = repository.findByBookingCodeOrderByIdAsc(code);
        if (records.isEmpty()) {
            throw new NotFoundException("Không tìm thấy mã đặt chỗ " + code
                    + " trên hệ thống hãng (vé cần đã thanh toán thành công)");
        }
        if (lastName == null || lastName.isBlank()) {
            throw new BadRequestException("Vui lòng nhập họ/tên hành khách để xác thực");
        }
        String queryName = lastName.trim().toLowerCase();
        boolean matches = records.stream()
                .anyMatch(r -> r.getPassengerName() != null && r.getPassengerName().toLowerCase().contains(queryName));
        if (!matches) {
            throw new BadRequestException("Họ/tên hành khách không khớp với mã đặt chỗ " + code);
        }
        return records;
    }

    private List<CheckInRecord> selectTargets(List<CheckInRecord> all, Long recordId, String idNumber) {
        if (recordId != null) {
            return all.stream()
                    .filter(r -> recordId.equals(r.getId()))
                    .findFirst()
                    .map(List::of)
                    .orElseThrow(() -> new BadRequestException("Không tìm thấy hành khách id = " + recordId + " trong đơn"));
        }
        if (idNumber != null && !idNumber.isBlank()) {
            String targetId = idNumber.trim();
            return all.stream()
                    .filter(r -> targetId.equalsIgnoreCase(r.getIdNumber()))
                    .findFirst()
                    .map(List::of)
                    .orElseThrow(() -> new BadRequestException("Không tìm thấy hành khách có CCCD/passport " + targetId));
        }
        return all;
    }

    private FlightRecord findLiveFlight(CheckInRecord rec) {
        if (rec.getFlightId() != null) {
            FlightRecord byId = flightRepository.findByFlightId(rec.getFlightId()).orElse(null);
            if (byId != null) return byId;
        }
        return flightRepository.findByFlightId(rec.getFlightNumber() + "-" + rec.getFlightDate()).orElse(null);
    }

    private String resolveGate(String flightId, String flightNumber, LocalDate flightDate) {
        FlightRecord f = flightRepository.findByFlightId(flightId)
                .or(() -> flightRepository.findByFlightId(flightNumber.toUpperCase() + "-" + flightDate))
                .orElse(null);
        return (f != null && f.getGate() != null) ? f.getGate() : "G01";
    }

    private record Eligibility(boolean eligible, String message) {}

    private Eligibility evaluateEligibility(List<CheckInRecord> records, FlightRecord liveFlight, boolean online) {
        boolean anyActive = records.stream().anyMatch(r -> "ACTIVE".equals(r.getTicketStatus()));
        if (!anyActive) {
            return new Eligibility(false, "Vé đã bị hủy, không thể làm thủ tục check-in");
        }
        if (liveFlight != null && "CANCELLED".equalsIgnoreCase(liveFlight.getStatus())) {
            return new Eligibility(false, "Chuyến bay đã bị hãng hủy. Vui lòng đổi sang chuyến ngày khác trên sàn bán vé.");
        }
        LocalDateTime dep = liveFlight != null ? liveFlight.getDepartureTime() : records.get(0).getDepartureTime();
        LocalDateTime now = LocalDateTime.now();
        if (!dep.isAfter(now)) {
            return new Eligibility(false, "Chuyến bay đã khởi hành, quầy check-in đã đóng");
        }

        long minutesLeft = Duration.between(now, dep).toMinutes();
        if (online) {
            if (minutesLeft > ONLINE_OPEN_HOURS_BEFORE * 60) {
                return new Eligibility(false,
                        "Online Check-in chỉ mở trước giờ khởi hành 24 giờ (mở lúc "
                                + dep.minusHours(ONLINE_OPEN_HOURS_BEFORE) + ")");
            }
            if (minutesLeft < ONLINE_CLOSE_MINUTES_BEFORE) {
                return new Eligibility(false,
                        "Online Check-in đã đóng (trước giờ bay 45 phút). Vui lòng đến quầy thủ tục sân bay.");
            }
            return new Eligibility(true, "Đủ điều kiện làm thủ tục Online Check-in của hãng");
        } else {
            if (minutesLeft < COUNTER_CLOSE_MINUTES_BEFORE) {
                return new Eligibility(false, "Quầy thủ tục đã đóng (dưới 20 phút trước giờ khởi hành)");
            }
            return new Eligibility(true, "Đủ điều kiện làm thủ tục check-in tại quầy hãng");
        }
    }

    private String str(Object value) {
        if (value == null) return null;
        String s = value.toString().trim();
        return s.isEmpty() ? null : s;
    }
}
