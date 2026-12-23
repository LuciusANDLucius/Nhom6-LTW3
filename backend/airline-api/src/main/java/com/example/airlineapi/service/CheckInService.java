package com.example.airlineapi.service;

import com.example.airlineapi.dto.CheckInLookupResponse;
import com.example.airlineapi.dto.CheckInRequest;
import com.example.airlineapi.dto.CheckInTicketDTO;
import com.example.airlineapi.dto.FlightCloseResponse;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.exception.NotFoundException;
import com.example.airlineapi.model.AirlineUser;
import com.example.airlineapi.model.CheckInRecord;
import com.example.airlineapi.model.FlightRecord;
import com.example.airlineapi.model.TicketSyncMarker;
import com.example.airlineapi.repository.CheckInRepository;
import com.example.airlineapi.repository.TicketSyncMarkerRepository;
import com.example.airlineapi.repository.FlightRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.text.Normalizer;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

/**
 * Nghiệp vụ làm thủ tục Check-in & DCS thuộc hệ thống HÃNG BAY (không thuộc sàn bán vé):
 * - Đồng bộ dữ liệu vé đã thanh toán / đổi chuyến / hủy từ sàn qua RabbitMQ vào bảng airline_checkins.
 * - Hành khách tự tra cứu & check-in trực tuyến (/v1/checkin/**) trong cửa sổ 24 giờ -> 45 phút trước giờ bay.
 * - Nhân viên quầy check-in của hãng (CHECKIN_STAFF / AIRLINE_ADMIN) làm thủ tục quầy (cân hành lý, tính quá cước,
 *   sinh Bag Tag, gán dịch vụ đặc biệt SSR, đổi ghế tại quầy), quét thẻ lên tàu (Boarding Pass), bốc dỡ hành lý
 *   khách No-show (PPBM) và Chốt chuyến (Flight Close + Final Passenger Manifest).
 * - Phân quyền phạm vi sân bay (stationCode) cho CHECKIN_STAFF.
 */
@Service
public class CheckInService {
    private static final Logger log = LoggerFactory.getLogger(CheckInService.class);
    private static final long ONLINE_OPEN_HOURS_BEFORE = 24;
    private static final long ONLINE_CLOSE_MINUTES_BEFORE = 45;
    private static final long COUNTER_CLOSE_MINUTES_BEFORE = 20;
    private static final long COUNTER_OPEN_HOURS_BEFORE = 3;
    private static final long BOARDING_OPEN_MINUTES_BEFORE = 60;
    private static final int MAX_BAGS_PER_PASSENGER = 5;
    private static final double MAX_KG_PER_BAG = 32.0;
    private static final long EXCESS_BAGGAGE_RATE_VND_PER_KG = 50_000L;

    private final CheckInRepository repository;
    private final TicketSyncMarkerRepository syncMarkers;
    private final FlightRepository flightRepository;
    private final AirlineSeatService seatService;
    private final AuditLogService audit;

    public CheckInService(CheckInRepository repository, FlightRepository flightRepository,
                          AirlineSeatService seatService, AuditLogService audit,
                          TicketSyncMarkerRepository syncMarkers) {
        this.syncMarkers = syncMarkers;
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

        if (event.get("sequence") instanceof Number sequence) {
            TicketSyncMarker marker = syncMarkers.findById(code).orElseGet(() -> new TicketSyncMarker(code));
            if (sequence.longValue() <= marker.getLastSequence()) {
                log.info("Bỏ qua tin đồng bộ cũ của vé {} [{}]", code, action);
                return;
            }
            marker.setLastSequence(sequence.longValue());
            syncMarkers.save(marker);
        }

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
        String flightId = str(event.get("flightId"));
        LocalDate flightDate = flightDateOf(flightId, depTime);
        if (flightId == null) {
            flightId = flightNumber.toUpperCase() + "-" + flightDate;
        }

        String gate = resolveGate(flightId, flightNumber, flightDate);
        boolean isExchange = "TICKET_EXCHANGED".equalsIgnoreCase(action);
        int allowance = allowanceByFare(fareClass);

        for (Object item : passengerList) {
            if (!(item instanceof Map<?, ?> rawMap)) continue;
            Map<String, Object> p = (Map<String, Object>) rawMap;
            String fullName = str(p.get("fullName"));
            String idNumber = str(p.get("idNumber"));
            String seatNumber = str(p.get("seatNumber"));
            if (fullName == null || idNumber == null) continue;

            CheckInRecord rec = repository.findByBookingCodeAndIdNumber(code, idNumber)
                    .orElseGet(CheckInRecord::new);
            // Sự kiện có thể được gửi lại: vé đã hủy thì tin xuất vé cũ không được làm nó sống lại
            if ("TICKET_ISSUED".equalsIgnoreCase(action) && "CANCELLED".equals(rec.getTicketStatus())) continue;
            boolean movedFlight = rec.getFlightId() != null && !rec.getFlightId().equals(flightId);
            boolean checkedIn = "CHECKED_IN".equals(rec.getCheckinStatus()) || "BOARDED".equals(rec.getCheckinStatus());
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
            // Khách đã check-in thì ghế do hãng quyết định, trừ khi đổi sang chuyến khác
            if (movedFlight || !checkedIn) {
                rec.setSeatNumber(seatNumber != null ? seatNumber.toUpperCase() : null);
            }
            rec.setFareClass(fareClass);
            rec.setPassengerType(str(p.get("passengerType")));
            rec.setGuardianName(str(p.get("guardianName")));
            rec.setPurchasedBaggageKg(p.get("baggageKg") instanceof Number kg ? kg.intValue() : 0);
            String syncSsr = str(p.get("specialServiceCode"));
            if (syncSsr != null && CheckInRecord.VALID_SSR.contains(syncSsr.toUpperCase())) {
                rec.setSpecialServiceCode(syncSsr.toUpperCase());
            }
            String syncSsrNote = str(p.get("specialServiceNote"));
            if (syncSsrNote != null) {
                rec.setSpecialServiceNote(syncSsrNote);
            }
            if (p.get("extraSeatCount") instanceof Number exst) {
                rec.setExtraSeatCount(exst.intValue());
            }
            if (p.get("petCount") instanceof Number pet) {
                rec.setPetCount(pet.intValue());
            }
            // Gói mua thêm tính theo tổng kg, nên lấy mức cao hơn giữa gói mua và mức kèm hạng vé
            rec.setBaggageAllowanceKg(rec.occupiesSeat() ? Math.max(allowance, rec.getPurchasedBaggageKg()) : 0);
            rec.setTicketStatus("ACTIVE");
            rec.setGate(gate);

            if ((isExchange && movedFlight) || rec.getCheckinStatus() == null) {
                rec.setCheckinStatus("NOT_CHECKED_IN");
                rec.setBoardingPassCode(null);
                rec.setSequenceNumber(null);
                rec.setBoardingTime(null);
                rec.setBagTagCode(null);
                rec.setCheckedBaggageCount(0);
                rec.setCheckedBaggageWeightKg(0.0);
                rec.setExcessBaggageFee(0L);
                rec.setBaggageOffloaded(false);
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

    // Mã chuyến có dạng VV101-2026-12-24: ngày trong mã là ngày khai thác gốc, không đổi khi hoãn qua nửa đêm
    private LocalDate flightDateOf(String flightId, LocalDateTime departure) {
        if (flightId != null && flightId.matches(".*-\\d{4}-\\d{2}-\\d{2}")) {
            return LocalDate.parse(flightId.substring(flightId.length() - 10));
        }
        return departure.toLocalDate();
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
                records.stream().map(CheckInTicketDTO::forPassenger).toList());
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
        int baggage = req.getCheckedBaggageCount() == null ? 0 : req.getCheckedBaggageCount();

        List<CheckInTicketDTO> result = new ArrayList<>();
        String requestedSeat = req.getSeatNumber();
        for (CheckInRecord rec : targets) {
            if ("CHECKED_IN".equals(rec.getCheckinStatus()) || "BOARDED".equals(rec.getCheckinStatus())) {
                result.add(CheckInTicketDTO.forPassenger(rec));
                continue;
            }
            // Một ghế khách chọn chỉ gán cho một người; người còn lại trong nhóm được gán ghế tự động
            String seatForRec = null;
            if (rec.occupiesSeat() && (rec.getSeatNumber() == null || rec.getSeatNumber().isBlank())) {
                seatForRec = requestedSeat;
                requestedSeat = null;
            }
            performCheckIn(rec, liveFlight, rec.occupiesSeat() ? baggage : 0, req.getCheckedBaggageWeightKg(),
                    req.getSpecialServiceCode(), seatForRec, "ONLINE", "PASSENGER");
            result.add(CheckInTicketDTO.forPassenger(rec));
        }
        return result;
    }

    /** Lấy danh sách thẻ lên máy bay (boarding pass) đã check-in của một mã đặt chỗ. */
    @Transactional(readOnly = true)
    public List<CheckInTicketDTO> getBoardingPasses(String bookingCode, String lastName) {
        List<CheckInRecord> records = findAndVerifyForPassenger(bookingCode, lastName);
        List<CheckInTicketDTO> passes = records.stream()
                .filter(r -> "CHECKED_IN".equals(r.getCheckinStatus()) || "BOARDED".equals(r.getCheckinStatus()))
                .map(CheckInTicketDTO::forPassenger)
                .toList();
        if (passes.isEmpty()) {
            throw new BadRequestException("Mã đặt chỗ " + bookingCode.trim().toUpperCase()
                    + " chưa hoàn tất thủ tục check-in");
        }
        return passes;
    }

    /** Nhân viên check-in hãng xem manifest danh sách hành khách theo chuyến hoặc theo mã đặt chỗ (có ràng buộc sân bay). */
    @Transactional(readOnly = true)
    public List<CheckInTicketDTO> listForStaff(String flightNumber, LocalDate date, String bookingCode,
                                               String role, String stationCode) {
        if (bookingCode != null && !bookingCode.isBlank()) {
            List<CheckInRecord> recs = repository.findByBookingCodeOrderByIdAsc(bookingCode.trim().toUpperCase());
            if (!recs.isEmpty()) {
                assertStationAccess(recs.get(0).getDepartureAirport(), role, stationCode);
            }
            return recs.stream().map(CheckInTicketDTO::of).toList();
        }
        if (flightNumber == null || flightNumber.isBlank()) {
            throw new BadRequestException("Cần truyền flightNumber (và date) hoặc bookingCode");
        }
        String normNum = flightNumber.trim().toUpperCase();
        LocalDate targetDate = date != null ? date : LocalDate.now();
        FlightRecord live = flightRepository.findByFlightId(normNum + "-" + targetDate).orElse(null);
        if (live != null) {
            assertStationAccess(live.getDepartureAirport(), role, stationCode);
        }
        List<CheckInRecord> list = repository.findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(
                normNum, targetDate);
        if (live == null && !list.isEmpty()) {
            assertStationAccess(list.get(0).getDepartureAirport(), role, stationCode);
        }
        return list.stream().map(CheckInTicketDTO::of).toList();
    }

    /** Nhân viên quầy hãng làm thủ tục check-in tại quầy (cân hành lý, tính quá cước, Bag Tag, SSR, chọn/đổi ghế). */
    @Transactional
    public List<CheckInTicketDTO> counterCheckIn(CheckInRequest req, String actor, String role, String stationCode) {
        if (req == null || req.getBookingCode() == null || req.getBookingCode().isBlank()) {
            throw new BadRequestException("Cần nhập mã đặt chỗ (bookingCode)");
        }
        String code = req.getBookingCode().trim().toUpperCase();
        List<CheckInRecord> records = repository.findByBookingCodeOrderByIdAsc(code);
        if (records.isEmpty()) {
            throw new NotFoundException("Không tìm thấy vé với mã đặt chỗ " + code + " trên hệ thống hãng");
        }
        assertStationAccess(records.get(0).getDepartureAirport(), role, stationCode);

        FlightRecord liveFlight = findLiveFlight(records.get(0));
        Eligibility eligibility = evaluateEligibility(records, liveFlight, false);
        if (!eligibility.eligible()) {
            throw new BadRequestException(eligibility.message());
        }

        List<CheckInRecord> targets = selectTargets(records, req.getCheckinRecordId(), req.getIdNumber());
        int baggage = req.getCheckedBaggageCount() == null ? 0 : req.getCheckedBaggageCount();

        List<CheckInTicketDTO> result = new ArrayList<>();
        for (CheckInRecord rec : targets) {
            if ("NOT_CHECKED_IN".equals(rec.getCheckinStatus())) {
                performCheckIn(rec, liveFlight, rec.occupiesSeat() ? baggage : 0, req.getCheckedBaggageWeightKg(),
                        req.getSpecialServiceCode(), req.getSeatNumber(), "COUNTER", actor);
                audit.record(actor, "COUNTER_CHECKIN", rec.getBookingCode() + "/" + rec.getSeatNumber(),
                        "Check-in quầy: " + rec.getPassengerName() + " (" + rec.getFlightNumber()
                                + "), ghế " + rec.getSeatNumber()
                                + ", hành lý " + baggage + " kiện / " + rec.getCheckedBaggageWeightKg() + "kg"
                                + (rec.getExcessBaggageFee() > 0 ? " (quá cước " + rec.getExcessBaggageFee() + "đ)" : "")
                                + (rec.getBagTagCode() != null ? ", tag " + rec.getBagTagCode() : "")
                                + (!"NONE".equals(rec.getSpecialServiceCode()) ? ", SSR=" + rec.getSpecialServiceCode() : ""));
            }
            result.add(CheckInTicketDTO.of(rec));
        }
        return result;
    }

    /** Đổi ghế cho hành khách ngay tại quầy check-in và đồng bộ ghế cũ/mới sang Sàn qua RabbitMQ. */
    @Transactional
    public CheckInTicketDTO changeSeatAtCounter(Long id, String newSeatNumber, String actor,
                                                String role, String stationCode) {
        CheckInRecord rec = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy hồ sơ check-in id = " + id));
        assertStationAccess(rec.getDepartureAirport(), role, stationCode);
        if (!"ACTIVE".equals(rec.getTicketStatus())) {
            throw new BadRequestException("Vé đã bị hủy, không thể đổi ghế");
        }
        if ("BOARDED".equals(rec.getCheckinStatus())) {
            throw new BadRequestException("Hành khách đã lên máy bay, không thể đổi ghế tại quầy");
        }
        if (!rec.occupiesSeat()) {
            throw new BadRequestException("Em bé ngồi cùng người lớn, không có ghế riêng");
        }
        FlightRecord live = findLiveFlight(rec);
        if (live != null && live.isFlightClosed()) {
            throw new BadRequestException("Chuyến bay đã chốt sổ, không thể đổi ghế");
        }
        String oldSeat = rec.getSeatNumber();
        String assigned = seatService.reassignSeatAtCounter(
                rec.getFlightNumber(), rec.getFlightDate(), oldSeat, newSeatNumber, rec.getFareClass(), actor);
        rec.setSeatNumber(assigned);
        rec.setUpdatedAt(LocalDateTime.now());
        repository.save(rec);
        audit.record(actor, "CHANGE_SEAT_COUNTER", rec.getBookingCode() + "/" + assigned,
                "Đổi ghế tại quầy cho " + rec.getPassengerName() + " (" + rec.getFlightNumber()
                        + "): " + (oldSeat != null ? oldSeat : "Chưa có") + " -> " + assigned);
        return CheckInTicketDTO.of(rec);
    }

    /** Nhân viên cửa khởi hành xác nhận hành khách đã lên máy bay (BOARDED). */
    @Transactional
    public CheckInTicketDTO markBoarded(Long id, String actor, String role, String stationCode) {
        CheckInRecord rec = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy hồ sơ check-in id = " + id));
        assertStationAccess(rec.getDepartureAirport(), role, stationCode);
        if (!"ACTIVE".equals(rec.getTicketStatus())) {
            throw new BadRequestException("Vé đã bị hủy, không thể lên máy bay");
        }
        if ("BOARDED".equals(rec.getCheckinStatus())) {
            throw new BadRequestException("Hành khách đã xác nhận lên máy bay trước đó");
        }
        if (!"CHECKED_IN".equals(rec.getCheckinStatus())) {
            throw new BadRequestException("Hành khách chưa làm thủ tục check-in");
        }
        FlightRecord live = findLiveFlight(rec);
        if (live != null && live.isFlightClosed()) {
            throw new BadRequestException("Chuyến bay đã chốt sổ, không thể cho khách lên máy bay");
        }
        LocalDateTime boardingOpensAt = (live != null ? live.getDepartureTime() : rec.getDepartureTime())
                .minusMinutes(BOARDING_OPEN_MINUTES_BEFORE);
        if (LocalDateTime.now().isBefore(boardingOpensAt)) {
            throw new BadRequestException("Chỉ được cho khách lên máy bay từ " + formatTime(boardingOpensAt)
                    + " (" + BOARDING_OPEN_MINUTES_BEFORE + " phút trước giờ bay)");
        }
        requireGuardianCheckedIn(rec);
        LocalDateTime now = LocalDateTime.now();
        rec.setCheckinStatus("BOARDED");
        rec.setBoardedAt(now);
        rec.setUpdatedAt(now);
        repository.save(rec);
        audit.record(actor, "BOARD_PASSENGER", rec.getBookingCode() + "/" + rec.getSeatNumber(),
                "Xác nhận lên máy bay: " + rec.getPassengerName() + " (" + rec.getFlightNumber() + ")");
        return CheckInTicketDTO.of(rec);
    }

    /** Quét / nhập nhanh mã Boarding Pass tại cửa khởi hành để xác nhận lên máy bay trong 1 bước. */
    @Transactional
    public CheckInTicketDTO boardByCode(String boardingPassCode, String actor, String role, String stationCode) {
        if (boardingPassCode == null || boardingPassCode.isBlank()) {
            throw new BadRequestException("Vui lòng nhập hoặc quét mã Boarding Pass (VD: BP-VV101-...)");
        }
        String norm = boardingPassCode.trim().toUpperCase();
        CheckInRecord rec = repository.findByBoardingPassCode(norm)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy thẻ lên máy bay mã " + norm));
        return markBoarded(rec.getId(), actor, role, stationCode);
    }

    /** Xác nhận đã bốc dỡ hành lý ký gửi khỏi hầm tàu cho hành khách No-show (quy tắc an ninh PPBM). */
    @Transactional
    public CheckInTicketDTO offloadBaggage(Long id, String actor, String role, String stationCode) {
        CheckInRecord rec = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy hồ sơ check-in id = " + id));
        assertStationAccess(rec.getDepartureAirport(), role, stationCode);
        if (rec.getCheckedBaggageCount() <= 0) {
            throw new BadRequestException("Hành khách " + rec.getPassengerName() + " không có hành lý ký gửi cần bốc dỡ");
        }
        if ("BOARDED".equals(rec.getCheckinStatus()) && "ACTIVE".equalsIgnoreCase(rec.getTicketStatus())) {
            throw new BadRequestException("Hành khách đã lên máy bay, không cần bốc dỡ hành lý");
        }
        if (rec.isBaggageOffloaded()) {
            throw new BadRequestException("Hành lý của " + rec.getPassengerName() + " đã được xác nhận bốc dỡ trước đó");
        }
        rec.setBaggageOffloaded(true);
        rec.setUpdatedAt(LocalDateTime.now());
        repository.save(rec);
        audit.record(actor, "OFFLOAD_BAGGAGE", rec.getBookingCode() + "/" + rec.getBagTagCode(),
                "Xác nhận bốc dỡ hành lý No-show cho " + rec.getPassengerName()
                        + " (" + rec.getCheckedBaggageCount() + " kiện, " + rec.getCheckedBaggageWeightKg() + "kg)");
        return CheckInTicketDTO.of(rec);
    }

    /** Xem bảng tổng hợp Manifest & trạng thái chốt chuyến (chưa chốt). */
    @Transactional(readOnly = true)
    public FlightCloseResponse getFlightManifest(String flightNumber, LocalDate date, String role, String stationCode) {
        if (flightNumber == null || flightNumber.isBlank()) {
            throw new BadRequestException("Cần truyền số hiệu chuyến bay");
        }
        String normNum = flightNumber.trim().toUpperCase();
        LocalDate targetDate = date != null ? date : LocalDate.now();
        FlightRecord flight = flightRepository.findByFlightId(normNum + "-" + targetDate)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy chuyến " + normNum + " ngày " + targetDate));
        assertStationAccess(flight.getDepartureAirport(), role, stationCode);

        List<CheckInRecord> active = loadActivePassengers(normNum, targetDate);
        List<CheckInTicketDTO> unloaded = findUnloadedNoShowBags(normNum, targetDate);
        return buildCloseResponse(flight, active, unloaded, false,
                flight.isFlightClosed() ? "Chuyến bay đã hoàn tất chốt sổ (Final Manifest)." : "Chuyến bay đang mở thủ tục.");
    }

    /**
     * Chốt chuyến bay (Flight Close) và xuất Final Passenger Manifest:
     * - Kiểm tra quy tắc an ninh hàng không PPBM: nếu có khách đã CHECKED_IN + gửi hành lý nhưng không BOARDED
     *   và chưa xác nhận bốc dỡ hành lý -> chặn chốt chuyến và cảnh báo đỏ danh sách khách/Bag Tag cần bốc dỡ.
     */
    @Transactional
    public FlightCloseResponse closeFlight(String flightNumber, LocalDate date, String actor,
                                           String role, String stationCode) {
        if (flightNumber == null || flightNumber.isBlank()) {
            throw new BadRequestException("Cần truyền số hiệu chuyến bay");
        }
        String normNum = flightNumber.trim().toUpperCase();
        LocalDate targetDate = date != null ? date : LocalDate.now();
        FlightRecord flight = flightRepository.findByFlightId(normNum + "-" + targetDate)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy chuyến " + normNum + " ngày " + targetDate));
        assertStationAccess(flight.getDepartureAirport(), role, stationCode);

        if ("CANCELLED".equalsIgnoreCase(flight.getStatus())) {
            throw new BadRequestException("Chuyến bay đã bị hủy, không thể chốt chuyến");
        }
        LocalDateTime closeOpensAt = flight.getDepartureTime().minusMinutes(COUNTER_CLOSE_MINUTES_BEFORE);
        if (!flight.isFlightClosed() && LocalDateTime.now().isBefore(closeOpensAt)) {
            throw new BadRequestException("Chỉ được chốt chuyến sau khi quầy check-in đóng ("
                    + COUNTER_CLOSE_MINUTES_BEFORE + " phút trước giờ bay, từ " + closeOpensAt.format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy")) + ")");
        }

        List<CheckInRecord> active = loadActivePassengers(normNum, targetDate);
        List<CheckInTicketDTO> unloaded = findUnloadedNoShowBags(normNum, targetDate);

        if (!unloaded.isEmpty()) {
            return buildCloseResponse(flight, active, unloaded, true,
                    "CẢNH BÁO AN NINH HÀNG KHÔNG (PPBM): Có " + unloaded.size()
                            + " hành khách đã gửi hành lý ký gửi nhưng chưa lên máy bay (No-show). "
                            + "Bắt buộc xác nhận bốc dỡ hành lý khỏi hầm tàu trước khi chốt chuyến!");
        }

        if (!flight.isFlightClosed()) {
            LocalDateTime now = LocalDateTime.now();
            flight.setFlightClosed(true);
            flight.setFlightClosedAt(now);
            flight.setFlightClosedBy(actor);
            flight.setUpdatedAt(now);
            flightRepository.save(flight);

            long boarded = active.stream().filter(r -> "BOARDED".equals(r.getCheckinStatus())).count();
            audit.record(actor, "CLOSE_FLIGHT", flight.getFlightId(),
                    "Chốt chuyến & xuất Final Manifest: " + boarded + "/" + active.size() + " hành khách lên tàu");
        }

        return buildCloseResponse(flight, active, List.of(), false,
                "Đã chốt chuyến " + flight.getFlightNumber() + " thành công và xuất Bảng tổng hợp hành khách cuối (Final Manifest).");
    }

    /** Nhân viên hủy check-in khi hành khách cần đổi ghế/chuyến trước khi lên máy bay. */
    @Transactional
    public CheckInTicketDTO cancelCheckIn(Long id, String actor, String role, String stationCode) {
        CheckInRecord rec = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy hồ sơ check-in id = " + id));
        assertStationAccess(rec.getDepartureAirport(), role, stationCode);
        if ("BOARDED".equals(rec.getCheckinStatus())) {
            throw new BadRequestException("Hành khách đã lên máy bay, không thể hủy check-in");
        }
        if ("NOT_CHECKED_IN".equals(rec.getCheckinStatus())) {
            throw new BadRequestException("Hành khách chưa check-in");
        }
        FlightRecord live = findLiveFlight(rec);
        if (live != null && live.isFlightClosed()) {
            throw new BadRequestException("Chuyến bay đã chốt sổ, không thể hủy check-in");
        }
        boolean carriesCheckedInInfant = repository.findByBookingCodeOrderByIdAsc(rec.getBookingCode()).stream()
                .anyMatch(r -> !r.occupiesSeat() && rec.getPassengerName().equals(r.getGuardianName())
                        && !"NOT_CHECKED_IN".equals(r.getCheckinStatus()));
        if (rec.occupiesSeat() && carriesCheckedInInfant) {
            throw new BadRequestException("Hãy hủy check-in của em bé đi cùng trước");
        }
        // Hủy check-in xóa số kiện và tag: nếu hành lý đã gửi mà chưa bốc dỡ thì túi còn trong hầm sẽ mất dấu
        if (rec.getCheckedBaggageCount() > 0 && !rec.isBaggageOffloaded()) {
            throw new BadRequestException("Hành khách đã gửi " + rec.getCheckedBaggageCount()
                    + " kiện hành lý (tag " + rec.getBagTagCode() + "). Cần xác nhận bốc dỡ trước khi hủy check-in");
        }
        rec.setCheckinStatus("NOT_CHECKED_IN");
        rec.setBoardingPassCode(null);
        rec.setSequenceNumber(null);
        rec.setBoardingTime(null);
        rec.setCheckedBaggageCount(0);
        rec.setCheckedBaggageWeightKg(0.0);
        rec.setExcessBaggageFee(0L);
        rec.setBagTagCode(null);
        // Giữ nguyên specialServiceCode/note/extraSeatCount/petCount đã đăng ký từ sàn khi hủy check-in để đổi ghế
        rec.setBaggageOffloaded(false);
        rec.setCheckinChannel(null);
        rec.setCheckedInBy(null);
        rec.setCheckedInAt(null);
        rec.setUpdatedAt(LocalDateTime.now());
        repository.save(rec);
        audit.record(actor, "CANCEL_CHECKIN", rec.getBookingCode() + "/" + rec.getSeatNumber(),
                "Hủy check-in cho " + rec.getPassengerName() + " (" + rec.getFlightNumber() + ")");
        return CheckInTicketDTO.of(rec);
    }

    // Em bé chỉ được làm thủ tục / lên máy bay khi người lớn đi kèm đã check-in
    private void requireGuardianCheckedIn(CheckInRecord rec) {
        if (rec.occupiesSeat()) return;
        boolean ready = repository.findByBookingCodeOrderByIdAsc(rec.getBookingCode()).stream()
                .anyMatch(r -> r.occupiesSeat() && r.getPassengerName().equals(rec.getGuardianName())
                        && !"NOT_CHECKED_IN".equals(r.getCheckinStatus()));
        if (!ready) {
            throw new BadRequestException("Em bé phải làm thủ tục cùng người lớn đi kèm (" + rec.getGuardianName() + ")");
        }
    }

    private void performCheckIn(CheckInRecord rec, FlightRecord liveFlight, int baggageCount,
                                Double requestedWeightKg, String rawSsr,
                                String requestedSeatNumber, String channel, String actor) {
        validateBaggage(baggageCount, requestedWeightKg);
        requireGuardianCheckedIn(rec);
        String ssr = (rawSsr != null && !rawSsr.isBlank())
                ? normalizeSsr(rawSsr)
                : normalizeSsr(rec.getSpecialServiceCode());

        if (!rec.occupiesSeat()) {
            if (baggageCount > 0) {
                throw new BadRequestException("Em bé không có tiêu chuẩn hành lý ký gửi");
            }
        } else {
            if (requestedSeatNumber != null && !requestedSeatNumber.isBlank()
                    && isRestrictedFromExitRow(rec, ssr) && isExitRowSeat(requestedSeatNumber)) {
                throw new BadRequestException("Ghế " + requestedSeatNumber.trim().toUpperCase()
                        + " thuộc hàng cửa thoát hiểm — không gán cho Trẻ em hoặc Khách có dịch vụ đặc biệt/thú cưng!");
            }
            if (rec.getSeatNumber() == null || rec.getSeatNumber().isBlank()) {
                String assigned = seatService.assignSeatForCheckIn(
                        rec.getFlightNumber(), rec.getFlightDate(), requestedSeatNumber, rec.getFareClass(), actor);
                rec.setSeatNumber(assigned);
            } else if ("COUNTER".equals(channel) && requestedSeatNumber != null && !requestedSeatNumber.isBlank()
                    && !requestedSeatNumber.trim().equalsIgnoreCase(rec.getSeatNumber())) {
                String reassigned = seatService.reassignSeatAtCounter(
                        rec.getFlightNumber(), rec.getFlightDate(), rec.getSeatNumber(),
                        requestedSeatNumber, rec.getFareClass(), actor);
                rec.setSeatNumber(reassigned);
            }
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime effectiveDep = liveFlight != null ? liveFlight.getDepartureTime() : rec.getDepartureTime();
        String gate = (liveFlight != null && liveFlight.getGate() != null) ? liveFlight.getGate() : rec.getGate();
        if (gate == null || gate.isBlank()) {
            gate = "G01";
        }

        int seq = nextSequence(rec, liveFlight);
        String bpCode = String.format("BP-%s-%s-%03d", rec.getFlightNumber(), rec.getBookingCode(), seq);

        int allowanceKg = rec.occupiesSeat()
                ? Math.max(allowanceByFare(rec.getFareClass()), rec.getPurchasedBaggageKg()) : 0;
        double weightKg = 0.0;
        if (baggageCount > 0) {
            weightKg = (requestedWeightKg != null && requestedWeightKg > 0)
                    ? Math.round(requestedWeightKg * 10.0) / 10.0
                    : baggageCount * 15.0;
        }
        double excessKg = Math.max(0.0, weightKg - allowanceKg);
        long excessFee = (long) Math.ceil(excessKg) * EXCESS_BAGGAGE_RATE_VND_PER_KG;
        String bagTag = baggageCount > 0 ? String.format("BG-%s-%03d", rec.getFlightNumber(), seq) : null;

        rec.setDepartureTime(effectiveDep);
        rec.setGate(gate);
        rec.setBoardingTime(effectiveDep.minusMinutes(40));
        rec.setSequenceNumber(seq);
        rec.setBoardingPassCode(bpCode);
        rec.setCheckedBaggageCount(baggageCount);
        rec.setCheckedBaggageWeightKg(weightKg);
        rec.setBaggageAllowanceKg(allowanceKg);
        rec.setExcessBaggageFee(excessFee);
        rec.setBagTagCode(bagTag);
        rec.setSpecialServiceCode(ssr);
        rec.setBaggageOffloaded(false);
        rec.setCheckinStatus("CHECKED_IN");
        rec.setCheckinChannel(channel);
        rec.setCheckedInBy(actor != null ? actor : "PASSENGER");
        rec.setCheckedInAt(now);
        rec.setUpdatedAt(now);
        repository.save(rec);
    }

    // Giới hạn mỗi hành khách: tối đa 5 kiện, mỗi kiện không quá 32 kg
    private void validateBaggage(int count, Double weightKg) {
        if (count < 0) {
            throw new BadRequestException("Số kiện hành lý không được âm");
        }
        if (count > MAX_BAGS_PER_PASSENGER) {
            throw new BadRequestException("Mỗi hành khách được ký gửi tối đa " + MAX_BAGS_PER_PASSENGER + " kiện");
        }
        if (weightKg != null && (weightKg < 0 || weightKg > count * MAX_KG_PER_BAG)) {
            throw new BadRequestException("Trọng lượng hành lý không hợp lệ: " + count + " kiện được tối đa "
                    + (int) (count * MAX_KG_PER_BAG) + " kg (mỗi kiện " + (int) MAX_KG_PER_BAG + " kg)");
        }
    }

    private static String formatTime(LocalDateTime time) {
        return time.format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy"));
    }

    // Số thứ tự check-in chỉ tăng, không dùng lại kể cả khi hủy check-in (số này đi vào mã thẻ và tag hành lý).
    // Bộ đếm nằm trên dòng chuyến bay: câu UPDATE giữ khóa dòng tới hết transaction nên hai quầy không lấy trùng số.
    private int nextSequence(CheckInRecord rec, FlightRecord liveFlight) {
        int usedMax = repository.findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(
                        rec.getFlightNumber(), rec.getFlightDate()).stream()
                .map(CheckInRecord::getSequenceNumber)
                .filter(Objects::nonNull)
                .mapToInt(Integer::intValue)
                .max().orElse(0);
        if (liveFlight == null) {
            return usedMax + 1;
        }
        flightRepository.advanceCheckinSequence(liveFlight.getFlightId(), usedMax);
        return flightRepository.currentCheckinSequence(liveFlight.getFlightId());
    }

    private List<CheckInRecord> loadActivePassengers(String flightNumber, LocalDate date) {
        return repository.findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(flightNumber, date)
                .stream()
                .filter(r -> "ACTIVE".equalsIgnoreCase(r.getTicketStatus()))
                .toList();
    }

    // Hành lý phải bốc dỡ: khách đã check-in mà chưa lên tàu, VÀ mọi vé đã hủy còn hành lý trong hầm
    private List<CheckInTicketDTO> findUnloadedNoShowBags(String flightNumber, LocalDate date) {
        return repository.findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(flightNumber, date)
                .stream()
                .filter(r -> r.getCheckedBaggageCount() > 0 && !r.isBaggageOffloaded()
                        && (!"ACTIVE".equalsIgnoreCase(r.getTicketStatus())
                        || "CHECKED_IN".equals(r.getCheckinStatus())))
                .map(CheckInTicketDTO::of)
                .toList();
    }

    private FlightCloseResponse buildCloseResponse(FlightRecord flight, List<CheckInRecord> active,
                                                   List<CheckInTicketDTO> unloaded,
                                                   boolean blockedByBaggage, String message) {
        int totalBooked = active.size();
        int totalBoarded = (int) active.stream().filter(r -> "BOARDED".equals(r.getCheckinStatus())).count();
        int totalCheckedIn = (int) active.stream()
                .filter(r -> "CHECKED_IN".equals(r.getCheckinStatus()) || "BOARDED".equals(r.getCheckinStatus()))
                .count();
        int totalNoShow = Math.max(0, totalBooked - totalBoarded);
        int totalBags = active.stream()
                .filter(r -> !r.isBaggageOffloaded())
                .mapToInt(CheckInRecord::getCheckedBaggageCount)
                .sum();
        double totalWeight = Math.round(active.stream()
                .filter(r -> !r.isBaggageOffloaded())
                .mapToDouble(CheckInRecord::getCheckedBaggageWeightKg)
                .sum() * 10.0) / 10.0;
        long totalExcess = active.stream().mapToLong(CheckInRecord::getExcessBaggageFee).sum();
        int ssrCount = (int) active.stream().filter(r -> !"NONE".equalsIgnoreCase(r.getSpecialServiceCode())).count();

        return new FlightCloseResponse(
                flight.getFlightId(),
                flight.getFlightNumber(),
                flight.getFlightDate(),
                flight.getDepartureAirport(),
                flight.getArrivalAirport(),
                flight.getAircraftCode(),
                flight.getGate(),
                flight.getDepartureTime(),
                flight.isFlightClosed(),
                flight.getFlightClosedAt(),
                flight.getFlightClosedBy(),
                blockedByBaggage,
                message,
                unloaded,
                totalBooked,
                totalCheckedIn,
                totalBoarded,
                totalNoShow,
                totalBags,
                totalWeight,
                totalExcess,
                ssrCount,
                active.stream().map(CheckInTicketDTO::of).toList());
    }

    private void assertStationAccess(String departureAirport, String role, String stationCode) {
        if (!AirlineUser.ROLE_CHECKIN.equals(role)) {
            return;
        }
        if (stationCode == null || stationCode.isBlank() || AirlineUser.STATION_ALL.equalsIgnoreCase(stationCode)) {
            return;
        }
        if (departureAirport != null && !stationCode.equalsIgnoreCase(departureAirport)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Tài khoản nhân viên sân bay " + stationCode.toUpperCase()
                            + " chỉ được thao tác chuyến khởi hành từ " + stationCode.toUpperCase()
                            + " (chuyến này khởi hành từ " + departureAirport.toUpperCase() + ")");
        }
    }

    private int allowanceByFare(String fareClass) {
        if (fareClass == null) return 0;
        return switch (fareClass.trim().toLowerCase()) {
            case "business" -> 40;
            case "premium" -> 30;
            case "deluxe" -> 20;
            default -> 0;
        };
    }

    private boolean isRestrictedFromExitRow(CheckInRecord rec, String ssr) {
        return !"ADULT".equalsIgnoreCase(rec.getPassengerType())
                || (ssr != null && !"NONE".equalsIgnoreCase(ssr))
                || rec.getPetCount() > 0;
    }

    private boolean isExitRowSeat(String seatNumber) {
        if (seatNumber == null) return false;
        String digits = seatNumber.replaceAll("[^0-9]", "");
        return !digits.isEmpty() && Integer.parseInt(digits) == 5;
    }

    private String normalizeSsr(String raw) {
        if (raw == null || raw.isBlank()) return "NONE";
        String norm = raw.trim().toUpperCase();
        if (!CheckInRecord.VALID_SSR.contains(norm)) {
            throw new BadRequestException("Mã dịch vụ đặc biệt (SSR) không hợp lệ: " + raw);
        }
        return norm;
    }

    // Bỏ dấu tiếng Việt, viết hoa, gộp khoảng trắng: "Nguyễn  Văn An" -> "NGUYEN VAN AN"
    static String normalizeName(String name) {
        if (name == null) return "";
        String noAccent = Normalizer.normalize(name.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd').replace('Đ', 'D');
        return noAccent.toUpperCase(Locale.ROOT).replaceAll("\\s+", " ");
    }

    // Khớp khi khách nhập đúng nguyên phần HỌ (các từ đầu), phần TÊN (các từ cuối) hoặc cả họ tên.
    // Không chấp nhận một đoạn chữ bất kỳ nằm giữa tên (VD: "A" khớp mọi tên có chữ A).
    static boolean nameMatches(String passengerName, String normalizedQuery) {
        String full = normalizeName(passengerName);
        if (full.isEmpty() || normalizedQuery.isEmpty()) return false;
        return full.equals(normalizedQuery)
                || full.startsWith(normalizedQuery + " ")
                || full.endsWith(" " + normalizedQuery);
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
        String queryName = normalizeName(lastName);
        if (queryName.length() < 2) {
            throw new BadRequestException("Vui lòng nhập đầy đủ họ hoặc tên hành khách để xác thực");
        }
        boolean matches = records.stream()
                .anyMatch(r -> nameMatches(r.getPassengerName(), queryName));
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
        if (liveFlight != null && liveFlight.isFlightClosed()) {
            return new Eligibility(false, "Chuyến bay đã chốt sổ (Flight Closed), quầy thủ tục đã đóng hoàn toàn.");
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
            if (minutesLeft > COUNTER_OPEN_HOURS_BEFORE * 60) {
                return new Eligibility(false, "Quầy thủ tục chỉ mở trước giờ khởi hành " + COUNTER_OPEN_HOURS_BEFORE
                        + " giờ (mở lúc " + formatTime(dep.minusHours(COUNTER_OPEN_HOURS_BEFORE)) + ")");
            }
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
