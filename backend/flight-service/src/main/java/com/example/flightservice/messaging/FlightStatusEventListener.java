package com.example.flightservice.messaging;

import com.example.flightservice.config.RabbitConfig;
import com.example.flightservice.model.Airport;
import com.example.flightservice.model.Flight;
import com.example.flightservice.repository.AirportRepository;
import com.example.flightservice.repository.FlightRepository;
import com.example.flightservice.service.FlightService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Nhận sự kiện từ airline-api khi hãng đổi trạng thái hoặc giờ chuyến bay:
 * 1. Kiểm tra idempotent theo eventId (nhận trùng không xử lý lại).
 * 2. Cập nhật chuyến bay trong flight_db (KHÔNG đụng vào ghế), xóa cache tìm chuyến Redis.
 * 3. Phát tiếp sự kiện nội bộ flight.cancelled / flight.delayed sang flight.exchange cho booking-service.
 */
@Component
public class FlightStatusEventListener {
    private static final Logger log = LoggerFactory.getLogger(FlightStatusEventListener.class);
    private static final Set<String> VALID_STATUSES = Set.of("SCHEDULED", "DELAYED", "CANCELLED");

    private final FlightRepository flightRepository;
    private final AirportRepository airportRepository;
    private final FlightService flightService;
    private final RabbitTemplate rabbitTemplate;

    // Lưu các eventId đã xử lý để đảm bảo idempotent (giới hạn kích thước để tránh tốn RAM)
    private final Set<String> processedEventIds = ConcurrentHashMap.newKeySet();

    public FlightStatusEventListener(FlightRepository flightRepository,
                                     AirportRepository airportRepository,
                                     FlightService flightService,
                                     RabbitTemplate rabbitTemplate) {
        this.flightRepository = flightRepository;
        this.airportRepository = airportRepository;
        this.flightService = flightService;
        this.rabbitTemplate = rabbitTemplate;
    }

    @RabbitListener(queues = RabbitConfig.FLIGHT_STATUS_QUEUE)
    public void onAirlineFlightStatusChanged(Map<String, Object> event) {
        String eventId = str(event.get("eventId"));
        String externalId = str(event.get("externalId"));
        String flightNumber = str(event.get("flightNumber"));
        String flightDateStr = str(event.get("flightDate"));
        String newStatus = str(event.get("newStatus"));
        String reason = str(event.get("reason"));
        String newDepStr = str(event.get("newDepartureTime"));

        if (eventId != null && !processedEventIds.add(eventId)) {
            log.info("Bỏ qua sự kiện trùng eventId={} cho chuyến {}", eventId, externalId);
            return;
        }
        if (processedEventIds.size() > 5000) {
            processedEventIds.clear();
        }

        if (newStatus == null || !VALID_STATUSES.contains(newStatus.toUpperCase())) {
            log.warn("Sự kiện trạng thái không hợp lệ: {}", event);
            return;
        }
        String targetStatus = newStatus.toUpperCase();

        Flight flight = findFlight(externalId, flightNumber, flightDateStr);
        if (flight == null) {
            log.warn("Không tìm thấy chuyến {} ({} {}) trong flight_db để cập nhật từ sự kiện",
                    externalId, flightNumber, flightDateStr);
            return;
        }

        // Chuyến đã CANCELLED là trạng thái cuối, không đổi lại
        if ("CANCELLED".equals(flight.getStatus()) && !"CANCELLED".equals(targetStatus)) {
            log.info("Chuyến {} (id={}) đã CANCELLED, bỏ qua chuyển sang {}",
                    externalId, flight.getId(), targetStatus);
            return;
        }

        flight.setStatus(targetStatus);
        flight.setStatusReason(reason);
        if (event.get("delayMinutes") instanceof Number dm) {
            flight.setDelayMinutes(dm.intValue());
        } else if ("SCHEDULED".equals(targetStatus)) {
            flight.setDelayMinutes(0);
        }
        String opPhase = str(event.get("operationPhase"));
        if (opPhase != null) {
            flight.setOperationPhase(opPhase);
        } else if ("CANCELLED".equals(targetStatus)) {
            flight.setOperationPhase("CANCELLED");
        }
        String gate = str(event.get("gate"));
        if (gate != null) {
            flight.setGate(gate);
        }
        if (newDepStr != null) {
            LocalDateTime newDep = LocalDateTime.parse(newDepStr);
            Duration duration = Duration.between(flight.getDepartureTime(), flight.getArrivalTime());
            flight.setDepartureTime(newDep);
            flight.setArrivalTime(newDep.plus(duration));
        }
        flightRepository.save(flight);
        flightService.evictSearchCache();

        log.info("Đã cập nhật chuyến {} (id={}) sang {} từ sự kiện airline-api (eventId={})",
                externalId, flight.getId(), targetStatus, eventId);

        // Phát tiếp sự kiện nội bộ cho booking-service
        if ("CANCELLED".equals(targetStatus)) {
            publishInternal(RabbitConfig.FLIGHT_CANCELLED_KEY, eventId, flight, reason);
        } else if ("DELAYED".equals(targetStatus)) {
            publishInternal(RabbitConfig.FLIGHT_DELAYED_KEY, eventId, flight, reason);
        } else if (newDepStr != null) {
            // Chuyến đổi giờ hoặc khôi phục về giờ gốc -> báo booking-service cập nhật giờ trên vé
            publishInternal(RabbitConfig.FLIGHT_RESCHEDULED_KEY, eventId, flight, reason);
        }
    }

    private Flight findFlight(String externalId, String flightNumber, String flightDateStr) {
        if (externalId != null) {
            Flight byExt = flightRepository.findByExternalId(externalId).orElse(null);
            if (byExt != null) return byExt;
        }
        if (flightNumber != null && flightDateStr != null) {
            LocalDate day = LocalDate.parse(flightDateStr);
            List<Flight> list = flightRepository.findByFlightNumberAndDepartureTimeBetween(
                    flightNumber, day.atStartOfDay(), day.plusDays(1).atStartOfDay());
            if (!list.isEmpty()) return list.get(0);
        }
        return null;
    }

    private void publishInternal(String routingKey, String eventId, Flight flight, String reason) {
        String depCode = airportRepository.findById(flight.getDepartureAirportId())
                .map(Airport::getCode).orElse("");
        String arrCode = airportRepository.findById(flight.getArrivalAirportId())
                .map(Airport::getCode).orElse("");

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("eventId", eventId);
        payload.put("flightId", flight.getId());
        payload.put("externalId", flight.getExternalId());
        payload.put("flightNumber", flight.getFlightNumber());
        payload.put("departureCode", depCode);
        payload.put("arrivalCode", arrCode);
        payload.put("departureTime", flight.getDepartureTime() != null ? flight.getDepartureTime().toString() : null);
        payload.put("arrivalTime", flight.getArrivalTime() != null ? flight.getArrivalTime().toString() : null);
        payload.put("reason", reason);
        payload.put("occurredAt", LocalDateTime.now().toString());

        rabbitTemplate.convertAndSend(RabbitConfig.FLIGHT_EXCHANGE, routingKey, payload);
        log.info("Đã phát sự kiện nội bộ {} cho chuyến {} (flightId={}, eventId={})",
                routingKey, flight.getFlightNumber(), flight.getId(), eventId);
    }

    private String str(Object value) {
        if (value == null) return null;
        String s = value.toString().trim();
        return s.isEmpty() ? null : s;
    }
}
