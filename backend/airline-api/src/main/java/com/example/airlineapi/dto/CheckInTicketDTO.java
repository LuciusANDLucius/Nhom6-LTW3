package com.example.airlineapi.dto;

import com.example.airlineapi.model.CheckInRecord;

import java.time.LocalDate;
import java.time.LocalDateTime;

// Thông tin vé, hành lý (Bag Tag / quá cước), hỗ trợ đặc biệt (SSR) & thẻ lên máy bay của 1 hành khách
public record CheckInTicketDTO(
        Long id,
        String bookingCode,
        String passengerName,
        String idNumber,
        String flightNumber,
        LocalDate flightDate,
        String from,
        String to,
        LocalDateTime departureTime,
        String seatNumber,
        String fareClass,
        String ticketStatus,
        String checkinStatus,
        String boardingPassCode,
        Integer sequenceNumber,
        String gate,
        LocalDateTime boardingTime,
        int checkedBaggageCount,
        double checkedBaggageWeightKg,
        int baggageAllowanceKg,
        long excessBaggageFee,
        String bagTagCode,
        String specialServiceCode,
        boolean baggageOffloaded,
        String checkinChannel,
        String checkedInBy,
        LocalDateTime checkedInAt,
        LocalDateTime boardedAt) {

    public static CheckInTicketDTO of(CheckInRecord r) {
        return new CheckInTicketDTO(
                r.getId(), r.getBookingCode(), r.getPassengerName(), r.getIdNumber(),
                r.getFlightNumber(), r.getFlightDate(), r.getDepartureAirport(), r.getArrivalAirport(),
                r.getDepartureTime(), r.getSeatNumber(), r.getFareClass(),
                r.getTicketStatus(), r.getCheckinStatus(), r.getBoardingPassCode(),
                r.getSequenceNumber(), r.getGate(), r.getBoardingTime(),
                r.getCheckedBaggageCount(), r.getCheckedBaggageWeightKg(), r.getBaggageAllowanceKg(),
                r.getExcessBaggageFee(), r.getBagTagCode(), r.getSpecialServiceCode(),
                r.isBaggageOffloaded(),
                r.getCheckinChannel(), r.getCheckedInBy(),
                r.getCheckedInAt(), r.getBoardedAt());
    }
}
