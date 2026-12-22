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
        return build(r, r.getIdNumber());
    }

    // Dùng cho các API công khai (Online Check-in): che số CCCD/hộ chiếu, chỉ để lộ 4 số cuối
    public static CheckInTicketDTO forPassenger(CheckInRecord r) {
        return build(r, maskIdNumber(r.getIdNumber()));
    }

    static String maskIdNumber(String idNumber) {
        if (idNumber == null || idNumber.isBlank()) return idNumber;
        String id = idNumber.trim();
        if (id.length() <= 4) return "****";
        return "*".repeat(id.length() - 4) + id.substring(id.length() - 4);
    }

    private static CheckInTicketDTO build(CheckInRecord r, String idNumber) {
        return new CheckInTicketDTO(
                r.getId(), r.getBookingCode(), r.getPassengerName(), idNumber,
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
