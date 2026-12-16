package com.example.flightservice.messaging;

import com.example.flightservice.config.RabbitConfig;
import com.example.flightservice.provider.FlightData;
import com.example.flightservice.service.FlightSyncService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Nhận sự kiện flight.upserted từ airline-api khi hãng tạo chuyến mới, đổi giá/giờ hoặc cập nhật tiến trình khai thác,
 * rồi cập nhật flight_db ngay (không chờ lần kéo định kỳ 15 phút).
 */
@Component
public class FlightUpsertEventListener {
    private static final Logger log = LoggerFactory.getLogger(FlightUpsertEventListener.class);

    private final FlightSyncService syncService;

    public FlightUpsertEventListener(FlightSyncService syncService) {
        this.syncService = syncService;
    }

    @RabbitListener(queues = RabbitConfig.FLIGHT_UPSERT_QUEUE)
    public void onFlightUpserted(Map<String, Object> event) {
        FlightData flight;
        try {
            flight = new FlightData(
                    str(event.get("flightId")),
                    str(event.get("flightNumber")),
                    str(event.get("airline")),
                    str(event.get("from")),
                    str(event.get("to")),
                    LocalDateTime.parse(str(event.get("departureTime"))),
                    LocalDateTime.parse(str(event.get("arrivalTime"))),
                    ((Number) event.get("baseFare")).longValue(),
                    str(event.get("status")),
                    str(event.get("statusReason")),
                    str(event.get("aircraftCode")),
                    str(event.get("aircraftType")),
                    integer(event.get("legSequence")),
                    str(event.get("gate")),
                    integer(event.get("delayMinutes")) != null ? integer(event.get("delayMinutes")) : 0,
                    str(event.get("operationPhase")),
                    str(event.get("operationNote")));
        } catch (RuntimeException e) {
            log.warn("Bỏ qua sự kiện flight.upserted sai định dạng: {} ({})", event, e.getClass().getSimpleName());
            return;
        }

        int[] counts = syncService.applyAirlineEvent(flight);
        log.info("Đã áp dụng sự kiện flight.upserted cho chuyến {}: tạo {}, cập nhật {}, bỏ qua {} (eventId={})",
                flight.flightId(), counts[0], counts[1], counts[2], event.get("eventId"));
    }

    private String str(Object value) {
        if (value == null) return null;
        String s = value.toString().trim();
        return s.isEmpty() ? null : s;
    }

    private Integer integer(Object value) {
        if (value instanceof Number n) return n.intValue();
        return null;
    }
}
