package com.example.bookingservice.config;

import com.example.bookingservice.client.FlightClient;
import com.example.bookingservice.client.FlightInfo;
import com.example.bookingservice.client.SeatInfo;
import com.example.bookingservice.model.Booking;
import com.example.bookingservice.model.Passenger;
import com.example.bookingservice.repository.BookingRepository;
import com.example.bookingservice.repository.PassengerRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Nạp 24 đơn đặt vé mẫu nhiều kịch bản (CONFIRMED, PENDING_PAYMENT, EXPIRED, CANCELLED,
 * CANCELLED_BY_AIRLINE, REFUND_PENDING, REFUNDED, EXCHANGED...) từ seed/sample_bookings.json.
 * - Chạy idempotent theo booking_code, tự chờ flight-service đồng bộ chuyến xong rồi mới chốt ghế.
 */
@Component
public class SampleBookingSeeder {
    private static final Logger log = LoggerFactory.getLogger(SampleBookingSeeder.class);

    private final BookingRepository bookingRepository;
    private final PassengerRepository passengerRepository;
    private final FlightClient flightClient;
    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;
    private final AtomicBoolean completed = new AtomicBoolean(false);
    private int attempts = 0;

    public SampleBookingSeeder(BookingRepository bookingRepository,
                               PassengerRepository passengerRepository,
                               FlightClient flightClient,
                               JdbcTemplate jdbcTemplate,
                               ObjectMapper objectMapper) {
        this.bookingRepository = bookingRepository;
        this.passengerRepository = passengerRepository;
        this.flightClient = flightClient;
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    @Scheduled(initialDelay = 6000, fixedDelay = 12000)
    public void seedWhenReady() {
        if (completed.get() || attempts >= 10) {
            return;
        }
        attempts++;
        ClassPathResource res = new ClassPathResource("seed/sample_bookings.json");
        if (!res.exists()) {
            completed.set(true);
            return;
        }

        try (InputStream is = res.getInputStream()) {
            JsonNode root = objectMapper.readTree(is);
            JsonNode bookingsArr = root.path("bookings");
            if (!bookingsArr.isArray() || bookingsArr.isEmpty()) {
                completed.set(true);
                return;
            }

            // Chờ flight_db có chuyến đã đồng bộ từ airline-api (tránh race lúc mới khởi động)
            Long syncedFlights = querySingleLong("SELECT COUNT(*) FROM flight_db.flights");
            if (syncedFlights == null || syncedFlights == 0) {
                log.info("SampleBookingSeeder chờ flight-service đồng bộ chuyến bay (lần thử {})...", attempts);
                return;
            }

            Map<String, Long> userIdByEmail = loadUserIdMap();
            int createdBookings = 0;
            int createdPassengers = 0;

            for (JsonNode bNode : bookingsArr) {
                String code = bNode.path("booking_code").asText();
                if (code.isBlank() || bookingRepository.findByBookingCode(code).isPresent()) {
                    continue;
                }

                String extFlightId = bNode.path("flight_id").asText();
                String flightNumber = bNode.path("flight_number").asText();
                String depCode = bNode.path("departure_code").asText();
                String arrCode = bNode.path("arrival_code").asText();
                String flightDate = bNode.path("flight_date").asText();

                Long flightId = resolveFlightId(extFlightId, flightNumber, depCode, arrCode, flightDate);
                Map<String, Long> seatMap = loadSeatMap(flightId);

                String customerEmail = bNode.path("customer_email").asText();
                Long userId = userIdByEmail.getOrDefault(customerEmail.toLowerCase(), 1L);
                String status = bNode.path("status").asText("CONFIRMED");

                Booking b = new Booking();
                b.setBookingCode(code);
                b.setUserId(userId);
                b.setFlightId(flightId != null ? flightId : 0L);
                b.setFlightNumber(flightNumber);
                b.setDepartureCode(depCode);
                b.setArrivalCode(arrCode);
                b.setDepartureTime(parseDt(bNode.path("departure_time")));
                b.setArrivalTime(parseDt(bNode.path("arrival_time")));
                b.setFareClass(bNode.path("fare_class").asText("eco"));
                b.setBaseTicketPrice(dec(bNode.path("base_ticket_price")));
                b.setServiceFeeAmount(dec(bNode.path("service_fee_amount")));
                b.setAirportFeeAmount(dec(bNode.path("airport_fee_amount")));
                b.setTaxAmount(dec(bNode.path("tax_amount")));
                b.setServicesAmount(dec(bNode.path("services_amount")));
                b.setVoucherCode(textOrNull(bNode.path("voucher_code")));
                b.setDiscountAmount(dec(bNode.path("discount_amount")));
                b.setContactEmail(bNode.path("contact_email").asText(customerEmail));
                b.setContactPhone(bNode.path("contact_phone").asText("0901234567"));
                b.setTotalPrice(dec(bNode.path("total_price")));
                b.setStatus(status);

                if ("PENDING_PAYMENT".equals(status)) {
                    b.setHoldExpiresAt(LocalDateTime.now().plusMinutes(10));
                } else {
                    b.setHoldExpiresAt(parseDt(bNode.path("hold_expires_at")));
                }
                b.setPaidAt(parseDt(bNode.path("paid_at")));
                b.setPaymentMethod(textOrNull(bNode.path("payment_method")));
                b.setPaymentReference(textOrNull(bNode.path("payment_reference")));
                b.setRefundAmount(decOrNull(bNode.path("refund_amount")));
                b.setRefundedAt(parseDt(bNode.path("refunded_at")));
                b.setRefundReference(textOrNull(bNode.path("refund_reference")));
                b.setCancelReason(textOrNull(bNode.path("cancel_reason")));
                b.setExchangeEligible(bNode.path("exchange_eligible").asBoolean(false));
                b.setExchangeDeadline(parseDt(bNode.path("exchange_deadline")));
                b.setExchangePolicy(textOrNull(bNode.path("exchange_policy")));

                String exFromExt = textOrNull(bNode.path("exchanged_from_flight_id"));
                if (exFromExt != null) {
                    b.setExchangedFromFlightId(queryFlightIdByExternalId(exFromExt));
                }
                b.setExchangedFromFlightNumber(textOrNull(bNode.path("exchanged_from_flight_number")));
                b.setExchangedFromDepartureTime(parseDt(bNode.path("exchanged_from_departure_time")));
                b.setExchangedAt(parseDt(bNode.path("exchanged_at")));

                Booking saved = bookingRepository.save(b);
                createdBookings++;

                JsonNode paxArr = bNode.path("passengers");
                if (paxArr.isArray()) {
                    for (JsonNode pNode : paxArr) {
                        String seatNum = textOrNull(pNode.path("seat_number"));
                        Long seatId = (seatNum != null) ? seatMap.get(seatNum.toUpperCase()) : null;

                        Passenger p = new Passenger();
                        p.setBookingId(saved.getId());
                        p.setFullName(pNode.path("full_name").asText());
                        p.setIdNumber(pNode.path("id_number").asText());
                        p.setSeatId(seatId);
                        p.setSeatNumber(seatNum);
                        passengerRepository.save(p);
                        createdPassengers++;

                        // Đánh dấu ghế BOOKED trên flight-service cho đơn CONFIRMED / EXCHANGED
                        if (seatId != null && ("CONFIRMED".equals(status) || "EXCHANGED".equals(status))) {
                            try {
                                flightClient.updateSeatStatus(seatId, Map.of("status", "BOOKED"));
                            } catch (RuntimeException ignored) {
                                // fallback trực tiếp nếu Feign chưa sẵn sàng
                                markSeatBookedSql(seatId);
                            }
                        } else if (seatId != null && "PENDING_PAYMENT".equals(status)) {
                            try {
                                flightClient.holdSeat(seatId, userId);
                            } catch (RuntimeException ignored) {
                            }
                        }
                    }
                }
            }

            completed.set(true);
            if (createdBookings > 0) {
                log.info("Đã nạp {} đơn đặt vé mẫu ({} hành khách) nhiều kịch bản vào booking_db",
                        createdBookings, createdPassengers);
            }
        } catch (Exception e) {
            log.warn("SampleBookingSeeder thử lần {} chưa thành công: {}", attempts, e.getMessage());
        }
    }

    private Long resolveFlightId(String externalId, String flightNumber, String from, String to, String date) {
        Long id = queryFlightIdByExternalId(externalId);
        if (id != null) return id;
        try {
            List<FlightInfo> list = flightClient.searchFlights(from, to, date);
            if (list != null) {
                for (FlightInfo f : list) {
                    if (flightNumber.equalsIgnoreCase(f.getFlightNumber())) {
                        return f.getId();
                    }
                }
            }
        } catch (RuntimeException ignored) {
        }
        return queryFlightIdByExternalId(externalId);
    }

    private Long queryFlightIdByExternalId(String externalId) {
        try {
            List<Long> ids = jdbcTemplate.queryForList(
                    "SELECT id FROM flight_db.flights WHERE external_id = ? LIMIT 1", Long.class, externalId);
            return ids.isEmpty() ? null : ids.get(0);
        } catch (RuntimeException e) {
            return null;
        }
    }

    private Map<String, Long> loadSeatMap(Long flightId) {
        Map<String, Long> map = new HashMap<>();
        if (flightId == null || flightId <= 0) return map;
        try {
            List<SeatInfo> seats = flightClient.getSeats(flightId);
            if (seats != null) {
                for (SeatInfo s : seats) {
                    if (s.getSeatNumber() != null && s.getId() != null) {
                        map.put(s.getSeatNumber().toUpperCase(), s.getId());
                    }
                }
                return map;
            }
        } catch (RuntimeException ignored) {
        }
        try {
            jdbcTemplate.query(
                    "SELECT id, seat_number FROM flight_db.seats WHERE flight_id = ?",
                    rs -> {
                        map.put(rs.getString("seat_number").toUpperCase(), rs.getLong("id"));
                    },
                    flightId);
        } catch (RuntimeException ignored) {
        }
        return map;
    }

    private void markSeatBookedSql(Long seatId) {
        try {
            jdbcTemplate.update("UPDATE flight_db.seats SET status = 'BOOKED' WHERE id = ?", seatId);
        } catch (RuntimeException ignored) {
        }
    }

    private Map<String, Long> loadUserIdMap() {
        Map<String, Long> map = new HashMap<>();
        try {
            jdbcTemplate.query("SELECT id, email FROM user_db.users", rs -> {
                String email = rs.getString("email");
                if (email != null) map.put(email.toLowerCase(), rs.getLong("id"));
            });
        } catch (RuntimeException ignored) {
        }
        return map;
    }

    private Long querySingleLong(String sql) {
        try {
            return jdbcTemplate.queryForObject(sql, Long.class);
        } catch (RuntimeException e) {
            return null;
        }
    }

    private static String textOrNull(JsonNode n) {
        if (n == null || n.isMissingNode() || n.isNull()) return null;
        String s = n.asText();
        return s.isBlank() ? null : s;
    }

    private static LocalDateTime parseDt(JsonNode n) {
        String s = textOrNull(n);
        return s == null ? null : LocalDateTime.parse(s.replace(" ", "T"));
    }

    private static BigDecimal dec(JsonNode n) {
        if (n == null || n.isMissingNode() || n.isNull()) return BigDecimal.ZERO;
        return BigDecimal.valueOf(n.asLong(0L));
    }

    private static BigDecimal decOrNull(JsonNode n) {
        if (n == null || n.isMissingNode() || n.isNull()) return null;
        return BigDecimal.valueOf(n.asLong(0L));
    }
}
