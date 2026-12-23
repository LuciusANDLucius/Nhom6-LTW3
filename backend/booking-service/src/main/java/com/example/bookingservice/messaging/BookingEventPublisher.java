package com.example.bookingservice.messaging;

import com.example.bookingservice.config.RabbitConfig;
import com.example.bookingservice.model.Booking;
import com.example.bookingservice.model.OutboxEvent;
import com.example.bookingservice.repository.OutboxEventRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.example.bookingservice.model.Passenger;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Phát sự kiện bất đồng bộ từ booking-service sang RabbitMQ:
 * 1. booking.event -> user-service (tạo thông báo cho khách).
 * 2. booking.ticket.sync -> airline-api (đồng bộ vé đã thanh toán / đổi chuyến / hủy sang hệ thống Check-in của hãng).
 */
@Component
public class BookingEventPublisher {
    private static final Logger log = LoggerFactory.getLogger(BookingEventPublisher.class);

    private final RabbitTemplate rabbitTemplate;

    private final OutboxEventRepository outbox;
    private final ObjectMapper objectMapper;

    public BookingEventPublisher(RabbitTemplate rabbitTemplate, OutboxEventRepository outbox, ObjectMapper objectMapper) {
        this.rabbitTemplate = rabbitTemplate;
        this.outbox = outbox;
        this.objectMapper = objectMapper;
    }

    public void publish(String type, Long userId, String bookingCode, String message) {
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.ROUTING_KEY,
                    event(type, userId, bookingCode, message));
        } catch (RuntimeException e) {
            // RabbitMQ lỗi thì chỉ ghi log, không làm hỏng việc đặt vé
            log.warn("Không gửi được sự kiện {} sang RabbitMQ: {}", type, e.getMessage());
        }
    }

    // Ghi vào outbox cùng giao dịch của nơi gọi: RabbitMQ lỗi thì được gửi lại sau
    public void publishReliably(String type, Long userId, String bookingCode, String message) {
        saveToOutbox(RabbitConfig.ROUTING_KEY, event(type, userId, bookingCode, message), bookingCode);
    }

    private static Map<String, Object> event(String type, Long userId, String bookingCode, String message) {
        return Map.of("type", type, "userId", userId, "bookingCode", bookingCode, "message", message);
    }

    /**
     * Đồng bộ vé sang hệ thống Check-in của hãng bay (airline-api).
     * action: TICKET_ISSUED | TICKET_EXCHANGED | TICKET_CANCELLED.
     */
    public void publishTicketSync(String action, Booking booking, List<Passenger> passengers) {
        publishTicketSync(action, booking, passengers, null);
    }

    // airlineFlightId: mã chuyến bên hãng (giữ ngày gốc kể cả khi chuyến hoãn qua nửa đêm), null nếu chuyến chỉ có ở sàn
    public void publishTicketSync(String action, Booking booking, List<Passenger> passengers, String airlineFlightId) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("action", action);
        payload.put("bookingCode", booking.getBookingCode());
        payload.put("flightNumber", booking.getFlightNumber());
        payload.put("departureCode", booking.getDepartureCode());
        payload.put("arrivalCode", booking.getArrivalCode());
        payload.put("departureTime", booking.getDepartureTime() != null ? booking.getDepartureTime().toString() : null);
        if (airlineFlightId != null) {
            payload.put("flightId", airlineFlightId);
        } else if (booking.getFlightNumber() != null && booking.getDepartureTime() != null) {
            payload.put("flightId", booking.getFlightNumber() + "-" + booking.getDepartureTime().toLocalDate());
        }
        payload.put("fareClass", booking.getFareClass());
        payload.put("passengers", passengers.stream().map(p -> {
            Map<String, Object> pm = new LinkedHashMap<>();
            pm.put("fullName", p.getFullName());
            pm.put("idNumber", p.getIdNumber());
            pm.put("seatNumber", p.getSeatNumber()); // có thể null nếu khách chọn ghế lúc Check-in
            pm.put("passengerType", p.getPassengerType());
            pm.put("guardianName", p.getGuardianName());
            pm.put("baggageKg", p.getPurchasedBaggageKg());
            pm.put("specialServiceCode", p.getSpecialServiceCode());
            pm.put("specialServiceNote", p.getSpecialServiceNote());
            pm.put("extraSeatCount", p.getExtraSeatCount());
            pm.put("petCount", p.getPetCount());
            return pm;
        }).toList());

        // Không gửi thẳng: ghi vào outbox cùng giao dịch với đơn, OutboxRelay gửi và gửi lại đến khi thành công
        saveToOutbox(RabbitConfig.TICKET_SYNC_KEY, payload, booking.getBookingCode());
    }

    private void saveToOutbox(String routingKey, Map<String, Object> payload, String bookingCode) {
        try {
            outbox.save(new OutboxEvent(routingKey, objectMapper.writeValueAsString(payload)));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Không ghi được sự kiện " + routingKey + " của đơn " + bookingCode, e);
        }
    }
}
