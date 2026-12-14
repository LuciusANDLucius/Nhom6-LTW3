package com.example.bookingservice.dto;

import com.example.bookingservice.client.FlightInfo;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

// Trả về cho GET /api/bookings/{id}/exchange-options: chính sách đổi vé và danh sách chuyến ngày khác cùng tuyến
public record ExchangeOptionsResponse(
        Long bookingId,
        String bookingCode,
        String status,
        String route,
        String cancelledFlightNumber,
        LocalDateTime cancelledDepartureTime,
        String fareClass,
        int passengerCount,
        boolean exchangeEligible,
        BigDecimal exchangeFee,
        BigDecimal priceDifference,
        LocalDateTime exchangeDeadline,
        String policy,
        List<FlightInfo> availableFlights) {
}
