package com.example.airlineapi.dto;

import com.example.airlineapi.model.AirlineSeatRecord;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record AirlineSeatDTO(
        Long id,
        String flightId,
        String flightNumber,
        LocalDate flightDate,
        String seatNumber,
        String seatClass,
        String status,
        LocalDateTime updatedAt
) {
    public static AirlineSeatDTO from(AirlineSeatRecord r) {
        return new AirlineSeatDTO(
                r.getId(),
                r.getFlightId(),
                r.getFlightNumber(),
                r.getFlightDate(),
                r.getSeatNumber(),
                r.getSeatClass(),
                r.getStatus(),
                r.getUpdatedAt()
        );
    }
}
