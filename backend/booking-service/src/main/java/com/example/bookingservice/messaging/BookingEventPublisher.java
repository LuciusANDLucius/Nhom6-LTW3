package com.example.bookingservice.messaging;

import com.example.bookingservice.config.RabbitConfig;
import com.example.bookingservice.model.Booking;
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

    public BookingEventPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void publish(String type, Long userId, String bookingCode, String message) {
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.ROUTING_KEY, Map.of(
                    "type", type,
                    "userId", userId,
                    "bookingCode", bookingCode,
                    "message", message));
        } catch (RuntimeException e) {
            // RabbitMQ lỗi thì chỉ ghi log, không làm hỏng việc đặt vé
            log.warn("Không gửi được sự kiện {} sang RabbitMQ: {}", type, e.getMessage());
        }
    }

    /**
     * Đồng bộ vé sang hệ thống Check-in của hãng bay (airline-api).
     * action: TICKET_ISSUED | TICKET_EXCHANGED | TICKET_CANCELLED.
     */
    public void publishTicketSync(String action, Booking booking, List<Passenger> passengers) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("action", action);
            payload.put("bookingCode", booking.getBookingCode());
            payload.put("flightNumber", booking.getFlightNumber());
            payload.put("departureCode", booking.getDepartureCode());
            payload.put("arrivalCode", booking.getArrivalCode());
            payload.put("departureTime", booking.getDepartureTime() != null ? booking.getDepartureTime().toString() : null);
            if (booking.getFlightNumber() != null && booking.getDepartureTime() != null) {
                payload.put("flightId", booking.getFlightNumber() + "-" + booking.getDepartureTime().toLocalDate());
            }
            payload.put("fareClass", booking.getFareClass());
            payload.put("passengers", passengers.stream().map(p -> {
                Map<String, Object> pm = new LinkedHashMap<>();
                pm.put("fullName", p.getFullName());
                pm.put("idNumber", p.getIdNumber());
                pm.put("seatNumber", p.getSeatNumber()); // có thể null nếu khách chọn ghế lúc Check-in
                return pm;
            }).toList());

            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.TICKET_SYNC_KEY, payload);
            log.info("Đã phát sự kiện đồng bộ vé {} [{}] sang hệ thống Check-in hãng",
                    booking.getBookingCode(), action);
        } catch (RuntimeException e) {
            log.warn("Không gửi được sự kiện đồng bộ check-in {} cho vé {}: {}",
                    action, booking.getBookingCode(), e.getMessage());
        }
    }
}
