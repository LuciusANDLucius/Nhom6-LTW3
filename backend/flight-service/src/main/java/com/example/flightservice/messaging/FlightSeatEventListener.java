package com.example.flightservice.messaging;

import com.example.flightservice.config.RabbitConfig;
import com.example.flightservice.service.FlightService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.Map;

/**
 * Nhận sự kiện flight.seat.updated từ airline-api khi Hãng bay thay đổi trạng thái ghế,
 * rồi cập nhật bảng seats ở flight_db để Sàn hiển thị đồng bộ.
 */
@Component
public class FlightSeatEventListener {
    private static final Logger log = LoggerFactory.getLogger(FlightSeatEventListener.class);

    private final FlightService flightService;

    public FlightSeatEventListener(FlightService flightService) {
        this.flightService = flightService;
    }

    @RabbitListener(queues = RabbitConfig.FLIGHT_SEAT_QUEUE)
    public void onSeatUpdated(Map<String, Object> event) {
        try {
            String flightId = str(event.get("flightId"));
            String flightNumber = str(event.get("flightNumber"));
            String flightDateStr = str(event.get("flightDate"));
            String seatNumber = str(event.get("seatNumber"));
            String status = str(event.get("status"));
            LocalDate flightDate = flightDateStr != null ? LocalDate.parse(flightDateStr) : null;

            boolean updated = flightService.applyAirlineSeatUpdate(
                    flightId, flightNumber, flightDate, seatNumber, status);
            if (updated) {
                log.info("Đã đồng bộ trạng thái ghế từ hãng: {}/{} -> {} (eventId={})",
                        flightId, seatNumber, status, event.get("eventId"));
            } else {
                log.debug("Bỏ qua sự kiện flight.seat.updated vì chưa có chuyến/ghế trên sàn: {}/{}",
                        flightId, seatNumber);
            }
        } catch (RuntimeException e) {
            log.warn("Lỗi xử lý sự kiện flight.seat.updated: {} ({})", event, e.getMessage());
        }
    }

    private String str(Object value) {
        if (value == null) return null;
        String s = value.toString().trim();
        return s.isEmpty() ? null : s;
    }
}
