package com.example.bookingservice.messaging;

import com.example.bookingservice.client.FlightClient;
import com.example.bookingservice.config.RabbitConfig;
import com.example.bookingservice.model.Booking;
import com.example.bookingservice.model.Passenger;
import com.example.bookingservice.repository.BookingRepository;
import com.example.bookingservice.repository.PassengerRepository;
import com.example.bookingservice.service.BookingLocks;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.AmqpHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Nhận sự kiện nội bộ flight.cancelled / flight.delayed / flight.rescheduled từ flight-service:
 * - flight.cancelled:
 *   + Đơn CONFIRMED / EXCHANGED -> CANCELLED_BY_AIRLINE, mở chính sách đổi vé miễn phí sang ngày khác cùng tuyến (trong 30 ngày)
 *     hoặc hoàn tiền 100%, gửi thông báo cho khách và đồng bộ hủy vé sang hệ thống check-in hãng.
 *   + Đơn PENDING_PAYMENT (đang giữ chỗ 10 phút) -> CANCELLED_BY_AIRLINE, nhả khóa giữ ghế và báo khách.
 * - flight.delayed: giữ nguyên trạng thái, cập nhật giờ bay mới và gửi thông báo cho khách.
 */
@Component
public class FlightEventListener {
    private static final Logger log = LoggerFactory.getLogger(FlightEventListener.class);
    private static final int MAX_RETRIES = 3;
    private static final List<String> ACTIVE_STATUSES = List.of("CONFIRMED", "EXCHANGED");
    public static final String EXCHANGE_POLICY_TEXT =
            "Chuyến bay bị hãng hủy: được miễn phí đổi 1 lần sang chuyến khác cùng tuyến bay vào ngày khác (không phụ thu chênh lệch giá), hoặc nhận hoàn tiền 100%.";

    private final BookingRepository bookingRepository;
    private final PassengerRepository passengerRepository;
    private final FlightClient flightClient;
    private final BookingEventPublisher eventPublisher;
    private final RabbitTemplate rabbitTemplate;
    private final BookingLocks bookingLocks;

    private final Set<String> processedEventIds = ConcurrentHashMap.newKeySet();

    public FlightEventListener(BookingRepository bookingRepository,
                               PassengerRepository passengerRepository,
                               FlightClient flightClient,
                               BookingEventPublisher eventPublisher,
                               RabbitTemplate rabbitTemplate,
                               BookingLocks bookingLocks) {
        this.bookingRepository = bookingRepository;
        this.passengerRepository = passengerRepository;
        this.flightClient = flightClient;
        this.eventPublisher = eventPublisher;
        this.rabbitTemplate = rabbitTemplate;
        this.bookingLocks = bookingLocks;
    }

    @RabbitListener(queues = RabbitConfig.FLIGHT_EVENTS_QUEUE)
    public void onFlightEvent(Map<String, Object> event,
                              @Header(AmqpHeaders.RECEIVED_ROUTING_KEY) String routingKey) {
        String eventId = str(event.get("eventId"));
        if (eventId != null && !processedEventIds.add(eventId)) {
            log.info("Bỏ qua sự kiện trùng {} (eventId={})", routingKey, eventId);
            return;
        }
        if (processedEventIds.size() > 5000) {
            processedEventIds.clear();
        }

        Object rawFlightId = event.get("flightId");
        if (!(rawFlightId instanceof Number)) {
            log.warn("Sự kiện {} thiếu flightId: {}", routingKey, event);
            return;
        }
        Long flightId = ((Number) rawFlightId).longValue();
        String flightNumber = str(event.get("flightNumber"));
        String depCode = str(event.get("departureCode"));
        String arrCode = str(event.get("arrivalCode"));
        String depTimeStr = str(event.get("departureTime"));
        String arrTimeStr = str(event.get("arrivalTime"));
        String reason = str(event.get("reason"));

        // Gom một lượt cả vé còn hiệu lực (CONFIRMED, EXCHANGED) lẫn đơn đang chờ thanh toán, rồi quyết định theo trạng thái
        // đọc lại TRONG khóa: đơn vừa được thanh toán hay đổi vé sang chuyến này không bị lọt. Hỏi lại đến khi hết đơn mới.
        Set<Long> handled = new HashSet<>();
        boolean found = true;
        while (found) {
            found = false;
            List<Booking> affected = new ArrayList<>(bookingRepository.findByFlightIdAndStatus(flightId, "PENDING_PAYMENT"));
            affected.addAll(bookingRepository.findByFlightIdAndStatusIn(flightId, ACTIVE_STATUSES));
            log.info("Sự kiện {} cho chuyến {} (flightId={}): {} đơn cần xem", routingKey, flightNumber, flightId, affected.size());
            for (Booking booking : affected) {
                if (!handled.add(booking.getId())) continue;
                found = true;
                processWithRetry(booking, routingKey, eventId, flightNumber, depCode, arrCode, depTimeStr, arrTimeStr, reason);
            }
        }
    }

    private void processWithRetry(Booking booking, String routingKey, String eventId,
                                  String flightNumber, String depCode, String arrCode,
                                  String depTimeStr, String arrTimeStr, String reason) {
        RuntimeException lastError = null;
        for (int attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
                bookingLocks.lockedTransaction(booking.getId(), () -> {
                    Booking fresh = bookingRepository.findById(booking.getId()).orElse(null);
                    if (fresh == null) return null;
                    boolean cancelled = RabbitConfig.FLIGHT_CANCELLED_KEY.equals(routingKey);
                    if ("PENDING_PAYMENT".equals(fresh.getStatus())) {
                        if (cancelled) {
                            cancelPendingOnCancelledFlight(fresh, flightNumber, depCode, arrCode, reason);
                        } else if (depTimeStr != null && arrTimeStr != null) {
                            // Đơn đang chờ thanh toán cũng phải theo giờ mới
                            bookingRepository.updatePendingTimes(fresh.getId(),
                                    LocalDateTime.parse(depTimeStr), LocalDateTime.parse(arrTimeStr));
                        }
                    } else if (ACTIVE_STATUSES.contains(fresh.getStatus())) {
                        if (cancelled) {
                            handleCancelled(fresh, flightNumber, depCode, arrCode, reason);
                        } else if (RabbitConfig.FLIGHT_DELAYED_KEY.equals(routingKey)) {
                            handleDelayed(fresh, flightNumber, depCode, arrCode, depTimeStr, arrTimeStr, reason);
                        } else if (RabbitConfig.FLIGHT_RESCHEDULED_KEY.equals(routingKey)) {
                            handleRescheduled(fresh, depTimeStr, arrTimeStr);
                        }
                    }
                    return null;
                });
                return;
            } catch (RuntimeException e) {
                lastError = e;
                log.warn("Lỗi xử lý booking {} (lần {}/{}): {}",
                        booking.getBookingCode(), attempt, MAX_RETRIES, e.getMessage());
            }
        }
        log.error("Xử lý booking {} thất bại sau {} lần cho sự kiện {}, chuyển sang DLQ",
                booking.getBookingCode(), MAX_RETRIES, routingKey, lastError);
        sendToDlq(booking, routingKey, eventId, lastError != null ? lastError.getMessage() : "Unknown error");
    }

    private void handleCancelled(Booking booking, String flightNumber,
                                 String depCode, String arrCode, String reason) {
        Booking fresh = bookingRepository.findById(booking.getId()).orElse(null);
        if (fresh == null || !ACTIVE_STATUSES.contains(fresh.getStatus())) {
            return;
        }
        String finalReason = (reason != null) ? reason : "Hãng hủy chuyến";
        LocalDateTime baseDate = fresh.getDepartureTime() != null ? fresh.getDepartureTime() : LocalDateTime.now();

        fresh.setStatus("CANCELLED_BY_AIRLINE");
        fresh.setRefundAmount(fresh.getTotalPrice());
        fresh.setCancelReason(finalReason);
        fresh.setExchangeEligible(true);
        fresh.setExchangeDeadline(baseDate.plusDays(30));
        fresh.setExchangePolicy(EXCHANGE_POLICY_TEXT);
        bookingRepository.save(fresh);

        List<Passenger> passengers = passengerRepository.findByBookingId(fresh.getId());
        eventPublisher.publishTicketSync("TICKET_CANCELLED", fresh, passengers);

        String route = (depCode != null && arrCode != null)
                ? depCode + " → " + arrCode
                : fresh.getDepartureCode() + " → " + fresh.getArrivalCode();
        String msg = "Chuyến " + (flightNumber != null ? flightNumber : fresh.getFlightNumber())
                + " (" + route + ") đã bị hãng hủy (" + finalReason + "). Vé "
                + fresh.getBookingCode() + " được miễn phí đổi sang chuyến bay khác cùng tuyến vào ngày khác (hạn đến "
                + formatTime(fresh.getExchangeDeadline()) + ") hoặc hoàn tiền 100% ("
                + fresh.getTotalPrice().toPlainString() + "đ).";
        eventPublisher.publish("FLIGHT_CANCELLED", fresh.getUserId(), fresh.getBookingCode(), msg);
    }

    private void cancelPendingOnCancelledFlight(Booking fresh, String flightNumber,
                                                String depCode, String arrCode, String reason) {
        fresh.setStatus("CANCELLED_BY_AIRLINE");
        // Khách chưa thanh toán nên không có khoản nào phải hoàn (giống hủy đơn PENDING_PAYMENT ở BookingService)
        fresh.setRefundAmount(BigDecimal.ZERO);
        fresh.setCancelReason(reason != null ? reason : "Hãng hủy chuyến khi đang chờ thanh toán");
        fresh.setExchangeEligible(false);
        bookingRepository.save(fresh);

        List<Passenger> passengers = passengerRepository.findByBookingId(fresh.getId());
        for (Passenger p : passengers) {
            try {
                flightClient.releaseSeat(p.getSeatId(), fresh.getUserId());
            } catch (RuntimeException ignored) {
            }
        }
        String route = (depCode != null && arrCode != null)
                ? depCode + " → " + arrCode
                : fresh.getDepartureCode() + " → " + fresh.getArrivalCode();
        eventPublisher.publish("FLIGHT_CANCELLED", fresh.getUserId(), fresh.getBookingCode(),
                "Chuyến " + (flightNumber != null ? flightNumber : fresh.getFlightNumber()) + " (" + route
                        + ") đã bị hãng hủy. Đơn giữ chỗ " + fresh.getBookingCode() + " đã được hủy tự động.");
    }

    private void handleDelayed(Booking booking, String flightNumber,
                               String depCode, String arrCode, String depTimeStr, String arrTimeStr, String reason) {
        updateBookingTimes(booking, depTimeStr, arrTimeStr);

        String route = (depCode != null && arrCode != null)
                ? depCode + " → " + arrCode
                : booking.getDepartureCode() + " → " + booking.getArrivalCode();
        String formattedTime = formatTime(depTimeStr);
        String finalReason = (reason != null) ? " (" + reason + ")" : "";
        String msg = "Chuyến " + (flightNumber != null ? flightNumber : booking.getFlightNumber())
                + " (" + route + ") bị hoãn" + finalReason + ". Giờ khởi hành mới: "
                + formattedTime + ". Vé " + booking.getBookingCode() + " vẫn còn hiệu lực.";
        eventPublisher.publish("FLIGHT_DELAYED", booking.getUserId(), booking.getBookingCode(), msg);
    }

    private void handleRescheduled(Booking booking, String depTimeStr, String arrTimeStr) {
        LocalDateTime oldDeparture = booking.getDepartureTime();
        updateBookingTimes(booking, depTimeStr, arrTimeStr);
        if (depTimeStr == null || LocalDateTime.parse(depTimeStr).equals(oldDeparture)) return;
        eventPublisher.publish("FLIGHT_RESCHEDULED", booking.getUserId(), booking.getBookingCode(),
                "Chuyến " + booking.getFlightNumber() + " (" + booking.getDepartureCode() + " → "
                        + booking.getArrivalCode() + ") đổi giờ bay: từ " + formatTime(oldDeparture) + " sang "
                        + formatTime(depTimeStr) + ". Vé " + booking.getBookingCode() + " vẫn còn hiệu lực.");
    }

    private void updateBookingTimes(Booking booking, String depTimeStr, String arrTimeStr) {
        if (depTimeStr == null && arrTimeStr == null) return;
        Booking fresh = bookingRepository.findById(booking.getId()).orElse(null);
        if (fresh == null || !ACTIVE_STATUSES.contains(fresh.getStatus())) return;
        if (depTimeStr != null) {
            fresh.setDepartureTime(LocalDateTime.parse(depTimeStr));
        }
        if (arrTimeStr != null) {
            fresh.setArrivalTime(LocalDateTime.parse(arrTimeStr));
        }
        bookingRepository.save(fresh);
    }

    private void sendToDlq(Booking booking, String routingKey, String eventId, String errorMessage) {
        Map<String, Object> dlqMsg = new LinkedHashMap<>();
        dlqMsg.put("eventId", eventId);
        dlqMsg.put("routingKey", routingKey);
        dlqMsg.put("bookingId", booking.getId());
        dlqMsg.put("bookingCode", booking.getBookingCode());
        dlqMsg.put("flightId", booking.getFlightId());
        dlqMsg.put("error", errorMessage);
        dlqMsg.put("failedAt", LocalDateTime.now().toString());
        rabbitTemplate.convertAndSend(RabbitConfig.DLX_EXCHANGE, RabbitConfig.DLQ_ROUTING_KEY, dlqMsg);
    }

    private String formatTime(String iso) {
        if (iso == null) return "";
        try {
            return formatTime(LocalDateTime.parse(iso));
        } catch (RuntimeException e) {
            return iso;
        }
    }

    private String formatTime(LocalDateTime time) {
        return time == null ? "" : time.format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy"));
    }

    private String str(Object value) {
        if (value == null) return null;
        String s = value.toString().trim();
        return s.isEmpty() ? null : s;
    }
}
