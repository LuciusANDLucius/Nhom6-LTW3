package com.example.airlineapi.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;
import java.util.List;

// Trả về cho admin hãng bay: giống FlightData, có thêm warning (RabbitMQ) và affectedLegs (cảnh báo delay dây chuyền)
@JsonInclude(JsonInclude.Include.NON_NULL)
public record AdminFlightResponse(
        String flightId,
        String flightNumber,
        String airline,
        String from,
        String to,
        LocalDateTime departureTime,
        LocalDateTime arrivalTime,
        long baseFare,
        String status,
        String statusReason,
        String aircraftCode,
        String aircraftType,
        Integer legSequence,
        String gate,
        boolean delayed,
        int delayMinutes,
        String operationPhase,
        String operationPhaseLabel,
        String operationNote,
        LocalDateTime operationUpdatedAt,
        String publishStatus,
        String delayCode,
        LocalDateTime actualDepartureTime,
        LocalDateTime actualArrivalTime,
        boolean flightClosed,
        List<String> nextAllowedPhases,
        String warning,
        List<FlightData> affectedLegs,
        Boolean cascaded) {

    public static AdminFlightResponse of(FlightData f, String warning) {
        return of(f, warning, null, null);
    }

    public static AdminFlightResponse of(FlightData f, String warning,
                                         List<FlightData> affectedLegs, Boolean cascaded) {
        return new AdminFlightResponse(
                f.flightId(), f.flightNumber(), f.airline(), f.from(), f.to(),
                f.departureTime(), f.arrivalTime(), f.baseFare(),
                f.status(), f.statusReason(),
                f.aircraftCode(), f.aircraftType(), f.legSequence(), f.gate(),
                f.delayed(), f.delayMinutes(),
                f.operationPhase(), f.operationPhaseLabel(), f.operationNote(), f.operationUpdatedAt(),
                f.publishStatus(), f.delayCode(), f.actualDepartureTime(), f.actualArrivalTime(),
                f.flightClosed(), f.nextAllowedPhases(),
                warning,
                (affectedLegs == null || affectedLegs.isEmpty()) ? null : affectedLegs,
                cascaded);
    }
}
