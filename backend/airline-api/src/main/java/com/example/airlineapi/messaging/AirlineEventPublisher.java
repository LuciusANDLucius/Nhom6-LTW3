package com.example.airlineapi.messaging;

import com.example.airlineapi.config.RabbitConfig;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.model.AirlineSeatRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Phát sự kiện sang RabbitMQ khi hãng tạo chuyến, đổi giá, đổi trạng thái / giờ chuyến bay hoặc cập nhật tiến trình khai thác.
 * Nếu RabbitMQ lỗi: chỉ ghi log và trả cảnh báo, KHÔNG làm hỏng thao tác của admin.
 */
@Component
public class AirlineEventPublisher {
    private static final Logger log = LoggerFactory.getLogger(AirlineEventPublisher.class);

    private final RabbitTemplate rabbitTemplate;

    public AirlineEventPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    /** Trả về null nếu gửi thành công, hoặc chuỗi cảnh báo nếu RabbitMQ đang lỗi. */
    public String publishStatusChanged(FlightData flight, LocalDate flightDate, String oldStatus) {
        Map<String, Object> payload = new LinkedHashMap<>();
        String eventId = UUID.randomUUID().toString();
        payload.put("eventId", eventId);
        payload.put("externalId", flight.flightId());
        payload.put("flightNumber", flight.flightNumber());
        payload.put("flightDate", flightDate.toString());
        payload.put("oldStatus", oldStatus);
        payload.put("newStatus", flight.status());
        payload.put("reason", flight.statusReason());
        payload.put("delayMinutes", flight.delayMinutes());
        payload.put("operationPhase", flight.operationPhase());
        payload.put("gate", flight.gate());
        payload.put("newDepartureTime", flight.departureTime() != null ? flight.departureTime().toString() : null);
        payload.put("occurredAt", LocalDateTime.now().toString());

        try {
            rabbitTemplate.convertAndSend(RabbitConfig.AIRLINE_EXCHANGE, RabbitConfig.STATUS_CHANGED_KEY, payload);
            log.info("Đã phát sự kiện {} [{}] {} -> {} (eventId={})",
                    RabbitConfig.STATUS_CHANGED_KEY, flight.flightId(), oldStatus, flight.status(), eventId);
            return null;
        } catch (RuntimeException e) {
            log.error("Không gửi được sự kiện {} cho chuyến {} sang RabbitMQ: {}",
                    RabbitConfig.STATUS_CHANGED_KEY, flight.flightId(), e.getMessage());
            return "Thao tác đã lưu nhưng chưa gửi được sự kiện RabbitMQ ("
                    + e.getClass().getSimpleName() + "). flight-service sẽ tự cập nhật ở lần đồng bộ tiếp theo.";
        }
    }

    /**
     * Phát toàn bộ thông tin một chuyến (flight.upserted) để flight-service tạo mới hoặc cập nhật ngay,
     * không phải chờ lần kéo định kỳ 15 phút. Trả về null nếu thành công, hoặc cảnh báo nếu RabbitMQ lỗi.
     */
    public String publishFlightUpserted(FlightData flight) {
        Map<String, Object> payload = new LinkedHashMap<>();
        String eventId = UUID.randomUUID().toString();
        payload.put("eventId", eventId);
        payload.put("flightId", flight.flightId());
        payload.put("flightNumber", flight.flightNumber());
        payload.put("airline", flight.airline());
        payload.put("from", flight.from());
        payload.put("to", flight.to());
        payload.put("departureTime", flight.departureTime().toString());
        payload.put("arrivalTime", flight.arrivalTime().toString());
        payload.put("baseFare", flight.baseFare());
        payload.put("status", flight.status());
        payload.put("statusReason", flight.statusReason());
        payload.put("aircraftCode", flight.aircraftCode());
        payload.put("aircraftType", flight.aircraftType());
        payload.put("legSequence", flight.legSequence());
        payload.put("gate", flight.gate());
        payload.put("delayed", flight.delayed());
        payload.put("delayMinutes", flight.delayMinutes());
        payload.put("operationPhase", flight.operationPhase());
        payload.put("operationPhaseLabel", flight.operationPhaseLabel());
        payload.put("operationNote", flight.operationNote());
        payload.put("occurredAt", LocalDateTime.now().toString());

        try {
            rabbitTemplate.convertAndSend(RabbitConfig.AIRLINE_EXCHANGE, RabbitConfig.UPSERTED_KEY, payload);
            log.info("Đã phát sự kiện {} [{}] phase={} giá {} (eventId={})",
                    RabbitConfig.UPSERTED_KEY, flight.flightId(), flight.operationPhase(), flight.baseFare(), eventId);
            return null;
        } catch (RuntimeException e) {
            log.error("Không gửi được sự kiện {} cho chuyến {} sang RabbitMQ: {}",
                    RabbitConfig.UPSERTED_KEY, flight.flightId(), e.getMessage());
            return "Thao tác đã lưu nhưng chưa gửi được sự kiện RabbitMQ ("
                    + e.getClass().getSimpleName() + "). flight-service sẽ tự cập nhật ở lần đồng bộ tiếp theo.";
        }
    }

    /**
     * Phát sự kiện thay đổi trạng thái ghế (flight.seat.updated) sang flight-service (Sàn)
     * để Sàn chỉ hiển thị đúng trạng thái ghế do Hãng quản lý.
     */
    public String publishSeatStatusUpdated(AirlineSeatRecord seat) {
        Map<String, Object> payload = new LinkedHashMap<>();
        String eventId = UUID.randomUUID().toString();
        payload.put("eventId", eventId);
        payload.put("flightId", seat.getFlightId());
        payload.put("flightNumber", seat.getFlightNumber());
        payload.put("flightDate", seat.getFlightDate().toString());
        payload.put("seatNumber", seat.getSeatNumber());
        payload.put("seatClass", seat.getSeatClass());
        payload.put("status", seat.getStatus());
        payload.put("occurredAt", LocalDateTime.now().toString());

        try {
            rabbitTemplate.convertAndSend(RabbitConfig.AIRLINE_EXCHANGE, RabbitConfig.SEAT_UPDATED_KEY, payload);
            log.info("Đã phát sự kiện {} [{}/{}] -> {} (eventId={})",
                    RabbitConfig.SEAT_UPDATED_KEY, seat.getFlightId(), seat.getSeatNumber(), seat.getStatus(), eventId);
            return null;
        } catch (RuntimeException e) {
            log.error("Không gửi được sự kiện {} cho ghế {}/{}: {}",
                    RabbitConfig.SEAT_UPDATED_KEY, seat.getFlightId(), seat.getSeatNumber(), e.getMessage());
            return "Đã lưu trạng thái ghế ở hãng nhưng chưa đồng bộ được sang Sàn qua RabbitMQ ("
                    + e.getClass().getSimpleName() + ").";
        }
    }
}
