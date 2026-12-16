package com.example.airlineapi.service;

import com.example.airlineapi.dto.AirlineSeatDTO;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.exception.NotFoundException;
import com.example.airlineapi.messaging.AirlineEventPublisher;
import com.example.airlineapi.model.AirlineSeatRecord;
import com.example.airlineapi.model.CheckInRecord;
import com.example.airlineapi.repository.AirlineSeatRepository;
import com.example.airlineapi.repository.CheckInRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Quản lý tồn kho & trạng thái ghế thuộc HÃNG BAY.
 * Sơ đồ mặc định: 10 hàng x 6 cột (A-F): hàng 1-2 BUSINESS, hàng 3-10 ECONOMY (khớp với flight-service).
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

    public AirlineSeatService(AirlineSeatRepository seatRepository,
                              CheckInRepository checkInRepository,
                              FlightCatalogService catalogService,
                              AuditLogService audit,
                              AirlineEventPublisher eventPublisher) {
        this.seatRepository = seatRepository;
        this.checkInRepository = checkInRepository;
        this.catalogService = catalogService;
        this.audit = audit;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public List<AirlineSeatDTO> getSeats(String flightNumber, LocalDate date) {
        FlightData flight = catalogService.find(flightNumber.trim().toUpperCase(), date);
        List<AirlineSeatRecord> seats = ensureSeatsInitialized(flight, date);
        syncBookedFromCheckIns(flight, date, seats);
        return seats.stream()
                .sorted(Comparator.comparingInt(AirlineSeatService::seatRow)
                        .thenComparing(AirlineSeatRecord::getSeatNumber))
                .map(AirlineSeatDTO::from)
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
        ensureSeatsInitialized(flight, date);

        AirlineSeatRecord seat = seatRepository.findByFlightIdAndSeatNumber(flight.flightId(), normSeat)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy ghế " + normSeat + " trên chuyến " + flight.flightId()));

        String oldStatus = seat.getStatus();
        seat.setStatus(nextStatus);
        seat.setUpdatedAt(LocalDateTime.now());
        AirlineSeatRecord saved = seatRepository.save(seat);

        audit.record(actor, "UPDATE_SEAT_STATUS", flight.flightId() + "/" + normSeat,
                "Ghế " + normSeat + ": " + oldStatus + " -> " + nextStatus);

        String warning = eventPublisher.publishSeatStatusUpdated(saved);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("seat", AirlineSeatDTO.from(saved));
        if (warning != null) {
            result.put("warning", warning);
        }
        return result;
    }

    /**
     * Chọn hoặc tự động gán 1 ghế trống khi làm thủ tục Check-in cho vé chưa có ghế,
     * sau đó chốt BOOKED ở airline_seats và phát sự kiện RabbitMQ sang Sàn (flight-service).
     */
    @Transactional
    public String assignSeatForCheckIn(String flightNumber, LocalDate date,
                                       String requestedSeatNumber, String fareClass, String actor) {
        FlightData flight = catalogService.find(flightNumber.trim().toUpperCase(), date);
        List<AirlineSeatRecord> seats = ensureSeatsInitialized(flight, date);
        syncBookedFromCheckIns(flight, date, seats);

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
            if (!"AVAILABLE".equals(chosen.getStatus())) {
                throw new BadRequestException("Ghế " + norm + " không còn trống, vui lòng chọn ghế khác!");
            }
        } else {
            chosen = seats.stream()
                    .filter(s -> requiredCabin.equals(s.getSeatClass()) && "AVAILABLE".equals(s.getStatus()))
                    .sorted(Comparator.comparingInt(AirlineSeatService::seatRow)
                            .thenComparing(AirlineSeatRecord::getSeatNumber))
                    .findFirst()
                    .orElseThrow(() -> new BadRequestException("Chuyến bay đã hết ghế trống cho hạng vé này!"));
        }

        chosen.setStatus("BOOKED");
        chosen.setUpdatedAt(LocalDateTime.now());
        AirlineSeatRecord saved = seatRepository.save(chosen);
        eventPublisher.publishSeatStatusUpdated(saved);
        return saved.getSeatNumber();
    }

    /** Đồng bộ trạng thái ghế trong airline_seats khi nhận sự kiện vé thanh toán/hủy từ booking-service. */
    @Transactional
    @SuppressWarnings("unchecked")
    public void syncFromBookingEvent(Map<String, Object> event) {
        String action = str(event.get("action"));
        String bookingCode = str(event.get("bookingCode"));
        if (action == null || bookingCode == null) {
            return;
        }
        if ("TICKET_CANCELLED".equalsIgnoreCase(action)) {
            List<CheckInRecord> records = checkInRepository.findByBookingCodeOrderByIdAsc(bookingCode.toUpperCase());
            for (CheckInRecord r : records) {
                if (r.getFlightId() != null && r.getSeatNumber() != null) {
                    seatRepository.findByFlightIdAndSeatNumber(r.getFlightId(), r.getSeatNumber().toUpperCase())
                            .ifPresent(seat -> {
                                if ("BOOKED".equals(seat.getStatus())) {
                                    seat.setStatus("AVAILABLE");
                                    seat.setUpdatedAt(LocalDateTime.now());
                                    seatRepository.save(seat);
                                }
                            });
                }
            }
            return;
        }

        String flightNumber = str(event.get("flightNumber"));
        String depTimeStr = str(event.get("departureTime"));
        Object rawPassengers = event.get("passengers");
        if (flightNumber == null || depTimeStr == null || !(rawPassengers instanceof List<?> passengerList)) {
            return;
        }
        LocalDate flightDate = LocalDateTime.parse(depTimeStr).toLocalDate();
        String flightId = str(event.get("flightId"));
        if (flightId == null) {
            flightId = flightNumber.toUpperCase() + "-" + flightDate;
        }
        for (Object item : passengerList) {
            if (!(item instanceof Map<?, ?> rawMap)) continue;
            Map<String, Object> p = (Map<String, Object>) rawMap;
            String seatNum = str(p.get("seatNumber"));
            if (seatNum == null) continue;
            String normSeat = seatNum.toUpperCase();
            seatRepository.findByFlightIdAndSeatNumber(flightId, normSeat).ifPresent(seat -> {
                seat.setStatus("BOOKED");
                seat.setUpdatedAt(LocalDateTime.now());
                seatRepository.save(seat);
            });
        }
        log.debug("Đã đồng bộ ghế sang airline_seats cho sự kiện {} ({})", action, flightId);
    }

    private List<AirlineSeatRecord> ensureSeatsInitialized(FlightData flight, LocalDate date) {
        List<AirlineSeatRecord> existing = seatRepository.findByFlightId(flight.flightId());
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
                        flight.flightId(), flight.flightNumber(), date, num, seatClass, "AVAILABLE"));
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

    private void syncBookedFromCheckIns(FlightData flight, LocalDate date, List<AirlineSeatRecord> seats) {
        List<CheckInRecord> tickets = checkInRepository.findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(
                flight.flightNumber(), date);
        if (tickets.isEmpty()) return;
        Set<String> activeBookedSeats = new HashSet<>();
        for (CheckInRecord t : tickets) {
            if ("ACTIVE".equalsIgnoreCase(t.getTicketStatus()) && t.getSeatNumber() != null) {
                activeBookedSeats.add(t.getSeatNumber().toUpperCase());
            }
        }
        if (activeBookedSeats.isEmpty()) return;
        List<AirlineSeatRecord> dirty = new ArrayList<>();
        for (AirlineSeatRecord s : seats) {
            if (activeBookedSeats.contains(s.getSeatNumber()) && "AVAILABLE".equals(s.getStatus())) {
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

    private static String str(Object value) {
        if (value == null) return null;
        String s = value.toString().trim();
        return s.isEmpty() ? null : s;
    }
}
