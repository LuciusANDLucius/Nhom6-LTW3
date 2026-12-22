package com.example.airlineapi.service;

import com.example.airlineapi.dto.AirlineSeatDTO;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.exception.ConflictException;
import com.example.airlineapi.exception.NotFoundException;
import com.example.airlineapi.messaging.AirlineEventPublisher;
import com.example.airlineapi.model.AirlineSeatRecord;
import com.example.airlineapi.model.CheckInRecord;
import com.example.airlineapi.model.FlightRecord;
import com.example.airlineapi.repository.AirlineSeatRepository;
import com.example.airlineapi.repository.CheckInRepository;
import com.example.airlineapi.repository.FlightRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Quản lý tồn kho & trạng thái ghế thuộc HÃNG BAY (Source of Truth).
 * - Sơ đồ mặc định: 10 hàng x 6 cột (A-F): hàng 1-2 BUSINESS, hàng 3-10 ECONOMY (khớp với flight-service).
 * - Bảo vệ ghế đang có hành khách ACTIVE: không cho mở bán/khóa đè gây bán trùng ghế (double-booking).
 */
@Service
public class AirlineSeatService {
    private static final Logger log = LoggerFactory.getLogger(AirlineSeatService.class);
    private static final Set<String> VALID_STATUSES = Set.of("AVAILABLE", "HELD", "BOOKED", "BLOCKED");
    private static final String[] COLUMNS = {"A", "B", "C", "D", "E", "F"};

    private final AirlineSeatRepository seatRepository;
    private final CheckInRepository checkInRepository;
    private final FlightCatalogService catalogService;
    private final AuditLogService audit;
    private final AirlineEventPublisher eventPublisher;
    private final FlightRepository flightRepository;

    @PersistenceContext
    private EntityManager entityManager;

    public AirlineSeatService(AirlineSeatRepository seatRepository,
                              CheckInRepository checkInRepository,
                              FlightCatalogService catalogService,
                              AuditLogService audit,
                              AirlineEventPublisher eventPublisher,
                              FlightRepository flightRepository) {
        this.seatRepository = seatRepository;
        this.checkInRepository = checkInRepository;
        this.catalogService = catalogService;
        this.audit = audit;
        this.eventPublisher = eventPublisher;
        this.flightRepository = flightRepository;
    }

    @Transactional
    public List<AirlineSeatDTO> getSeats(String flightNumber, LocalDate date) {
        return getSeats(flightNumber, date, true);
    }

    /** Sơ đồ ghế công khai phục vụ hành khách Online Check-in (ẩn tên và mã đặt chỗ hành khách khác). */
    @Transactional
    public List<AirlineSeatDTO> getSeatsPublic(String flightNumber, LocalDate date) {
        return getSeats(flightNumber, date, false);
    }

    private List<AirlineSeatDTO> getSeats(String flightNumber, LocalDate date, boolean includePassengerInfo) {
        FlightData flight = catalogService.find(flightNumber.trim().toUpperCase(), date);
        List<AirlineSeatRecord> seats = ensureSeatsInitialized(flight.flightId(), flight.flightNumber(), date);
        Map<String, CheckInRecord> activeOccupants = loadActiveOccupants(flight.flightNumber(), date);
        syncBookedFromOccupants(seats, activeOccupants);
        return seats.stream()
                .sorted(Comparator.comparingInt(AirlineSeatService::seatRow)
                        .thenComparing(AirlineSeatRecord::getSeatNumber))
                .map(s -> includePassengerInfo
                        ? AirlineSeatDTO.from(s, activeOccupants.get(s.getSeatNumber()))
                        : AirlineSeatDTO.from(s))
                .toList();
    }

    @Transactional
    public Map<String, Object> updateSeatStatus(String flightNumber, LocalDate date,
                                                String seatNumber, String rawStatus, String actor) {
        if (rawStatus == null || !VALID_STATUSES.contains(rawStatus.trim().toUpperCase())) {
            throw new BadRequestException("Trạng thái ghế phải là: AVAILABLE, HELD, BOOKED hoặc BLOCKED");
        }
        String nextStatus = rawStatus.trim().toUpperCase();
        String normSeat = seatNumber.trim().toUpperCase();

        FlightData flight = catalogService.find(flightNumber.trim().toUpperCase(), date);
        lockFlightSeats(flight.flightId(), flight.flightNumber(), date);

        AirlineSeatRecord seat = seatRepository.findByFlightIdAndSeatNumber(flight.flightId(), normSeat)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy ghế " + normSeat + " trên chuyến " + flight.flightId()));

        // Bảo vệ ghế đã có hành khách ACTIVE ngồi (từ airline_checkins): không cho đổi sang AVAILABLE/HELD/BLOCKED
        Map<String, CheckInRecord> occupants = loadActiveOccupants(flight.flightNumber(), date);
        CheckInRecord occupant = occupants.get(normSeat);
        if (occupant != null && !"BOOKED".equals(nextStatus)) {
            throw new BadRequestException("Ghế " + normSeat + " đang thuộc về hành khách "
                    + occupant.getPassengerName() + " (mã đặt chỗ " + occupant.getBookingCode()
                    + "). Không thể mở bán hoặc khóa đè ghế có khách — hãy đổi ghế cho khách tại quầy Check-in trước.");
        }

        // Ghế đã bán qua sàn (chốt bằng API đối tác) nhưng chưa có hồ sơ check-in: cũng không được khóa / mở bán đè
        if (seat.getBookingCode() != null && "BOOKED".equals(seat.getStatus()) && !"BOOKED".equals(nextStatus)) {
            throw new BadRequestException("Ghế " + normSeat + " đã bán cho mã đặt chỗ " + seat.getBookingCode()
                    + ". Không thể mở bán hoặc khóa đè ghế có khách — cần hủy vé trước.");
        }

        String oldStatus = seat.getStatus();
        if ("AVAILABLE".equals(oldStatus) && !"AVAILABLE".equals(nextStatus) && occupant == null) {
            ensureSeatsForUnassigned(flight, date, seat);
        }
        seat.setStatus(nextStatus);
        seat.setBookingCode(null);   // nhân viên đổi tay: ghế không còn thuộc đơn nào của sàn
        seat.setUpdatedAt(LocalDateTime.now());
        AirlineSeatRecord saved = seatRepository.save(seat);

        audit.record(actor, "UPDATE_SEAT_STATUS", flight.flightId() + "/" + normSeat,
                "Ghế " + normSeat + ": " + oldStatus + " -> " + nextStatus);

        String warning = eventPublisher.publishSeatStatusUpdated(saved);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("seat", AirlineSeatDTO.from(saved, occupant));
        if (warning != null) {
            result.put("warning", warning);
        }
        return result;
    }

    // Vé đã bán nhưng chưa chọn ghế vẫn cần 1 ghế trong khoang: không cho khóa / giữ ghế trống cuối cùng dành cho họ
    private void ensureSeatsForUnassigned(FlightData flight, LocalDate date, AirlineSeatRecord taking) {
        boolean business = "BUSINESS".equals(taking.getSeatClass());
        long unassigned = checkInRepository
                .findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(flight.flightNumber(), date).stream()
                .filter(r -> "ACTIVE".equals(r.getTicketStatus()) && r.getSeatNumber() == null && r.occupiesSeat())
                .filter(r -> business == "business".equalsIgnoreCase(r.getFareClass()))
                .count();
        if (unassigned == 0) return;
        Map<String, CheckInRecord> occupants = loadActiveOccupants(flight.flightNumber(), date);
        long free = seatRepository.findByFlightId(flight.flightId()).stream()
                .filter(s -> taking.getSeatClass().equals(s.getSeatClass())
                        && "AVAILABLE".equals(s.getStatus())
                        && !occupants.containsKey(s.getSeatNumber()))
                .count();
        if (free - 1 < unassigned) {
            throw new BadRequestException("Không thể lấy ghế " + taking.getSeatNumber() + ": còn " + unassigned
                    + " vé " + (business ? "thương gia" : "phổ thông") + " đã bán chưa có ghế và chỉ còn "
                    + free + " ghế trống. Hãy gán ghế hoặc hủy vé cho khách trước.");
        }
    }

    /**
     * Chọn hoặc tự động gán 1 ghế trống khi làm thủ tục Check-in cho vé chưa có ghế,
     * sau đó chốt BOOKED ở airline_seats và phát sự kiện RabbitMQ sang Sàn (flight-service).
     */
    @Transactional
    public String assignSeatForCheckIn(String flightNumber, LocalDate date,
                                       String requestedSeatNumber, String fareClass, String actor) {
        FlightData flight = catalogService.find(flightNumber.trim().toUpperCase(), date);
        List<AirlineSeatRecord> seats = lockFlightSeats(flight.flightId(), flight.flightNumber(), date);
        Map<String, CheckInRecord> occupants = loadActiveOccupants(flight.flightNumber(), date);
        syncBookedFromOccupants(seats, occupants);

        String requiredCabin = "business".equalsIgnoreCase(fareClass) ? "BUSINESS" : "ECONOMY";
        AirlineSeatRecord chosen;

        if (requestedSeatNumber != null && !requestedSeatNumber.isBlank()) {
            String norm = requestedSeatNumber.trim().toUpperCase();
            chosen = seats.stream()
                    .filter(s -> norm.equals(s.getSeatNumber()))
                    .findFirst()
                    .orElseThrow(() -> new BadRequestException("Ghế " + norm + " không tồn tại trên chuyến " + flight.flightNumber()));
            if (!requiredCabin.equals(chosen.getSeatClass())) {
                throw new BadRequestException("Ghế " + norm + " không thuộc hạng "
                        + ("BUSINESS".equals(requiredCabin) ? "Thương gia" : "Phổ thông") + " của vé!");
            }
            if (!"AVAILABLE".equals(chosen.getStatus()) || occupants.containsKey(norm)) {
                throw new BadRequestException("Ghế " + norm + " không còn trống, vui lòng chọn ghế khác!");
            }
        } else {
            chosen = seats.stream()
                    .filter(s -> requiredCabin.equals(s.getSeatClass())
                            && "AVAILABLE".equals(s.getStatus())
                            && !occupants.containsKey(s.getSeatNumber()))
                    .sorted(Comparator.comparingInt(AirlineSeatService::seatRow)
                            .thenComparing(AirlineSeatRecord::getSeatNumber))
                    .findFirst()
                    .orElseThrow(() -> new BadRequestException("Chuyến bay đã hết ghế trống cho hạng vé này!"));
        }

        chosen.setStatus("BOOKED");
        chosen.setBookingCode(null);   // ghế gán lúc check-in: theo dõi qua hồ sơ check-in, không qua mã đặt chỗ trên ghế
        chosen.setUpdatedAt(LocalDateTime.now());
        AirlineSeatRecord saved = seatRepository.save(chosen);
        eventPublisher.publishSeatStatusUpdated(saved);
        return saved.getSeatNumber();
    }

    /**
     * Đổi ghế tại quầy Check-in: nhả ghế cũ về AVAILABLE và chốt ghế mới thành BOOKED,
     * phát cả 2 sự kiện seat.status.updated sang Sàn qua RabbitMQ.
     */
    @Transactional
    public String reassignSeatAtCounter(String flightNumber, LocalDate date,
                                        String oldSeatNumber, String newSeatNumber,
                                        String fareClass, String actor) {
        if (newSeatNumber == null || newSeatNumber.isBlank()) {
            throw new BadRequestException("Vui lòng chọn số ghế mới");
        }
        String normNew = newSeatNumber.trim().toUpperCase();
        String normOld = (oldSeatNumber == null || oldSeatNumber.isBlank()) ? null : oldSeatNumber.trim().toUpperCase();
        if (normNew.equals(normOld)) {
            return normNew;
        }

        FlightData flight = catalogService.find(flightNumber.trim().toUpperCase(), date);
        List<AirlineSeatRecord> seats = lockFlightSeats(flight.flightId(), flight.flightNumber(), date);
        Map<String, CheckInRecord> occupants = loadActiveOccupants(flight.flightNumber(), date);
        syncBookedFromOccupants(seats, occupants);

        AirlineSeatRecord target = seats.stream()
                .filter(s -> normNew.equals(s.getSeatNumber()))
                .findFirst()
                .orElseThrow(() -> new BadRequestException("Ghế " + normNew + " không tồn tại trên chuyến " + flight.flightNumber()));

        String requiredCabin = "business".equalsIgnoreCase(fareClass) ? "BUSINESS" : "ECONOMY";
        if (fareClass != null && !fareClass.isBlank() && !requiredCabin.equals(target.getSeatClass())) {
            throw new BadRequestException("Ghế " + normNew + " không thuộc hạng "
                    + ("BUSINESS".equals(requiredCabin) ? "Thương gia" : "Phổ thông") + " của vé");
        }
        if (!"AVAILABLE".equals(target.getStatus()) || occupants.containsKey(normNew)) {
            throw new BadRequestException("Ghế " + normNew + " đang ở trạng thái " + target.getStatus()
                    + ", không thể chuyển sang ghế này");
        }

        LocalDateTime now = LocalDateTime.now();
        target.setStatus("BOOKED");
        target.setBookingCode(null);
        target.setUpdatedAt(now);
        AirlineSeatRecord savedNew = seatRepository.save(target);
        eventPublisher.publishSeatStatusUpdated(savedNew);

        if (normOld != null) {
            seats.stream()
                    .filter(s -> normOld.equals(s.getSeatNumber()))
                    .findFirst()
                    .ifPresent(oldRec -> {
                        if ("BOOKED".equals(oldRec.getStatus())) {
                            oldRec.setStatus("AVAILABLE");
                            oldRec.setBookingCode(null);   // tránh mã cũ còn dính: hủy vé sau này nhả nhầm ghế người khác
                            oldRec.setUpdatedAt(now);
                            AirlineSeatRecord savedOld = seatRepository.save(oldRec);
                            eventPublisher.publishSeatStatusUpdated(savedOld);
                        }
                    });
        }
        return normNew;
    }

    /**
     * API đối tác (sàn bán vé) xin CHỐT ghế khi khách thanh toán. Hãng là bên quyết định cuối cùng:
     * - Khóa dòng các ghế (FOR UPDATE) để hai đơn chốt cùng ghế cùng lúc chỉ một đơn thắng.
     * - Ghế AVAILABLE (hoặc HELD — sàn đang giữ tạm cho khách) -> BOOKED cho mã đặt chỗ này.
     * - Ghế đã BOOKED cho chính mã đặt chỗ này: coi như thành công (gọi lại nhiều lần vẫn cùng kết quả).
     * - Có bất kỳ ghế nào đã bán cho mã khác hoặc bị hãng khóa (BLOCKED): từ chối CẢ đơn (409), không đổi ghế nào.
     */
    @Transactional
    public List<AirlineSeatDTO> confirmTicket(String flightId, String bookingCode, List<String> seatNumbers) {
        String code = requireText(bookingCode, "mã đặt chỗ (bookingCode)").toUpperCase();
        if (seatNumbers == null || seatNumbers.isEmpty()) {
            throw new BadRequestException("Cần ít nhất 1 số ghế để chốt");
        }
        Set<String> wanted = new LinkedHashSet<>();
        for (String s : seatNumbers) {
            wanted.add(requireText(s, "số ghế").toUpperCase());
        }
        if (wanted.size() != seatNumbers.size()) {
            throw new BadRequestException("Danh sách ghế bị trùng");
        }

        FlightRecord flight = requireSellableFlight(flightId);
        ensureSeatsInitialized(flight.getFlightId(), flight.getFlightNumber(), flight.getFlightDate());
        List<AirlineSeatRecord> seats = lockedFresh(() -> seatRepository.lockSeats(flight.getFlightId(), wanted));
        if (seats.size() != wanted.size()) {
            Set<String> found = new HashSet<>();
            seats.forEach(s -> found.add(s.getSeatNumber()));
            List<String> missing = wanted.stream().filter(n -> !found.contains(n)).toList();
            throw new BadRequestException("Không có ghế " + String.join(", ", missing) + " trên chuyến " + flight.getFlightId());
        }

        List<String> unavailable = new ArrayList<>();
        for (AirlineSeatRecord seat : seats) {
            boolean mine = "BOOKED".equals(seat.getStatus()) && code.equals(seat.getBookingCode());
            boolean free = "AVAILABLE".equals(seat.getStatus()) || "HELD".equals(seat.getStatus());
            if (!mine && !free) {
                unavailable.add(seat.getSeatNumber());
            }
        }
        if (!unavailable.isEmpty()) {
            throw new ConflictException("Ghế " + String.join(", ", unavailable)
                    + " không còn trống trên hệ thống hãng (đã bán hoặc bị hãng khóa)");
        }

        LocalDateTime now = LocalDateTime.now();
        List<AirlineSeatRecord> changed = new ArrayList<>();
        for (AirlineSeatRecord seat : seats) {
            if ("BOOKED".equals(seat.getStatus())) continue;   // đã chốt cho chính đơn này từ lần gọi trước
            seat.setStatus("BOOKED");
            seat.setBookingCode(code);
            seat.setUpdatedAt(now);
            changed.add(seatRepository.save(seat));
        }
        if (!changed.isEmpty()) {
            audit.record("partner", "PARTNER_CONFIRM_SEATS", flight.getFlightId() + "/" + code,
                    "Chốt ghế " + changed.stream().map(AirlineSeatRecord::getSeatNumber).toList() + " cho mã " + code);
        }
        publishSeatsAfterCommit(changed);
        return seats.stream().map(s -> AirlineSeatDTO.from(s, null)).toList();
    }

    /**
     * API đối tác nhả ghế khi khách hủy vé / đổi sang chuyến khác: các ghế BOOKED của mã đặt chỗ -> AVAILABLE.
     * Không còn ghế nào của mã này thì coi như đã nhả (gọi lại nhiều lần vẫn cùng kết quả).
     */
    @Transactional
    public int releaseTicket(String flightId, String bookingCode) {
        String code = requireText(bookingCode, "mã đặt chỗ (bookingCode)").toUpperCase();
        String fid = requireText(flightId, "mã chuyến (flightId)");
        List<AirlineSeatRecord> seats = new ArrayList<>(seatRepository.findByFlightIdAndBookingCode(fid, code).stream()
                .filter(s -> "BOOKED".equals(s.getStatus()))
                .toList());
        // Ghế được gán lúc làm thủ tục check-in (không gắn mã đặt chỗ trên ghế): tìm qua hồ sơ check-in của mã này
        for (CheckInRecord r : checkInRepository.findByBookingCodeOrderByIdAsc(code)) {
            if (!fid.equals(r.getFlightId()) || r.getSeatNumber() == null) continue;
            seatRepository.findByFlightIdAndSeatNumber(fid, r.getSeatNumber().toUpperCase())
                    .filter(s -> "BOOKED".equals(s.getStatus()) && s.getBookingCode() == null)
                    .ifPresent(seats::add);
        }
        LocalDateTime now = LocalDateTime.now();
        List<AirlineSeatRecord> changed = new ArrayList<>();
        for (AirlineSeatRecord seat : seats) {
            seat.setStatus("AVAILABLE");
            seat.setBookingCode(null);
            seat.setUpdatedAt(now);
            changed.add(seatRepository.save(seat));
        }
        if (!changed.isEmpty()) {
            audit.record("partner", "PARTNER_RELEASE_SEATS", fid + "/" + code,
                    "Nhả ghế " + changed.stream().map(AirlineSeatRecord::getSeatNumber).toList() + " của mã " + code);
        }
        publishSeatsAfterCommit(changed);
        return changed.size();
    }

    private FlightRecord requireSellableFlight(String flightId) {
        String fid = requireText(flightId, "mã chuyến (flightId)");
        FlightRecord flight = flightRepository.findByFlightId(fid)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy chuyến bay " + fid + " trên hệ thống hãng"));
        if ("CANCELLED".equalsIgnoreCase(flight.getStatus())) {
            throw new ConflictException("Chuyến bay " + fid + " đã bị hãng hủy");
        }
        if (flight.isFlightClosed()) {
            throw new ConflictException("Chuyến bay " + fid + " đã chốt chuyến");
        }
        if (flight.getDepartureTime() != null && !flight.getDepartureTime().isAfter(LocalDateTime.now())) {
            throw new ConflictException("Chuyến bay " + fid + " đã khởi hành");
        }
        return flight;
    }

    // Báo sang sàn (flight.seat.updated) chỉ SAU KHI đã lưu thành công, tránh gửi thay đổi bị rollback
    private void publishSeatsAfterCommit(List<AirlineSeatRecord> seats) {
        if (seats.isEmpty()) return;
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            seats.forEach(eventPublisher::publishSeatStatusUpdated);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                seats.forEach(eventPublisher::publishSeatStatusUpdated);
            }
        });
    }

    private static String requireText(String value, String label) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("Thiếu " + label);
        }
        return value.trim();
    }

    // Tạo đủ ghế nếu chưa có rồi KHÓA toàn bộ ghế của chuyến (FOR UPDATE) trong transaction hiện tại.
    private List<AirlineSeatRecord> lockFlightSeats(String flightId, String flightNumber, LocalDate date) {
        ensureSeatsInitialized(flightId, flightNumber, date);
        return lockedFresh(() -> seatRepository.lockAllByFlightId(flightId));
    }

    // Câu FOR UPDATE có chờ khóa, nhưng nếu ghế đã được nạp từ trước trong transaction thì Hibernate trả lại bản cũ
    // trong bộ nhớ đệm (đơn đến sau vẫn thấy ghế "còn trống" -> bán trùng). Phải xóa bộ nhớ đệm TRƯỚC khi khóa để
    // dùng đúng kết quả của câu FOR UPDATE (refresh sau đó không được: MySQL REPEATABLE READ đọc lại ảnh chụp cũ).
    // Thực thể khác đã nạp trong transaction bị tách ra; lệnh save() sau đó của nơi gọi vẫn ghi được (merge).
    private List<AirlineSeatRecord> lockedFresh(java.util.function.Supplier<List<AirlineSeatRecord>> lockQuery) {
        entityManager.flush();
        entityManager.clear();
        return lockQuery.get();
    }

    private List<AirlineSeatRecord> ensureSeatsInitialized(String flightId, String flightNumber, LocalDate date) {
        List<AirlineSeatRecord> existing = seatRepository.findByFlightId(flightId);
        if (existing.size() >= 60) {
            return existing;
        }
        Set<String> present = new HashSet<>();
        existing.forEach(s -> present.add(s.getSeatNumber()));
        List<AirlineSeatRecord> toCreate = new ArrayList<>();
        for (int row = 1; row <= 10; row++) {
            String seatClass = row <= 2 ? "BUSINESS" : "ECONOMY";
            for (String col : COLUMNS) {
                String num = row + col;
                if (present.contains(num)) continue;
                toCreate.add(new AirlineSeatRecord(
                        flightId, flightNumber, date, num, seatClass, "AVAILABLE"));
            }
        }
        if (!toCreate.isEmpty()) {
            seatRepository.saveAll(toCreate);
            List<AirlineSeatRecord> merged = new ArrayList<>(existing);
            merged.addAll(toCreate);
            return merged;
        }
        return existing;
    }

    private Map<String, CheckInRecord> loadActiveOccupants(String flightNumber, LocalDate date) {
        List<CheckInRecord> tickets = checkInRepository.findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(
                flightNumber, date);
        Map<String, CheckInRecord> map = new HashMap<>();
        for (CheckInRecord t : tickets) {
            if ("ACTIVE".equalsIgnoreCase(t.getTicketStatus()) && t.getSeatNumber() != null && !t.getSeatNumber().isBlank()) {
                map.putIfAbsent(t.getSeatNumber().toUpperCase(), t);
            }
        }
        return map;
    }

    private void syncBookedFromOccupants(List<AirlineSeatRecord> seats, Map<String, CheckInRecord> occupants) {
        if (occupants.isEmpty()) return;
        List<AirlineSeatRecord> dirty = new ArrayList<>();
        for (AirlineSeatRecord s : seats) {
            if (occupants.containsKey(s.getSeatNumber()) && "AVAILABLE".equals(s.getStatus())) {
                s.setStatus("BOOKED");
                s.setUpdatedAt(LocalDateTime.now());
                dirty.add(s);
            }
        }
        if (!dirty.isEmpty()) {
            seatRepository.saveAll(dirty);
        }
    }

    private static int seatRow(AirlineSeatRecord r) {
        String num = r.getSeatNumber();
        if (num == null) return 999;
        String digits = num.replaceAll("[^0-9]", "");
        return digits.isEmpty() ? 999 : Integer.parseInt(digits);
    }
}
