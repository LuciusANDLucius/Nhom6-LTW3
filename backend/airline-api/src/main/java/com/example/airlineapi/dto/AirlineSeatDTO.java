package com.example.airlineapi.dto;

import com.example.airlineapi.model.AirlineSeatRecord;
import com.example.airlineapi.model.CheckInRecord;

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
        LocalDateTime updatedAt,
        String bookingCode,
        String passengerName,
        String checkinStatus,
        boolean occupiedByPassenger
) {
    public static AirlineSeatDTO from(AirlineSeatRecord r) {
        return from(r, null);
    }

    public static AirlineSeatDTO from(AirlineSeatRecord r, CheckInRecord occupant) {
        boolean occupied = occupant != null;
        return new AirlineSeatDTO(
                r.getId(),
                r.getFlightId(),
                r.getFlightNumber(),
                r.getFlightDate(),
                r.getSeatNumber(),
                r.getSeatClass(),
                r.getStatus(),
                r.getUpdatedAt(),
                occupied ? occupant.getBookingCode() : null,
                occupied ? occupant.getPassengerName() : null,
                occupied ? occupant.getCheckinStatus() : null,
                occupied
        );
    }
}
