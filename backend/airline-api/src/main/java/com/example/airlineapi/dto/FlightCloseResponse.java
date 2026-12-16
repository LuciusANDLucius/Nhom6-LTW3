package com.example.airlineapi.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Kết quả kiểm tra chốt chuyến (Flight Close) và Bảng tổng hợp hành khách cuối (Final Passenger Manifest).
 * Nếu có khách đã check-in + gửi hành lý nhưng không lên máy bay (No-show) mà chưa bốc dỡ hành lý,
 * blockedByBaggage = true và liệt kê unloadedBaggagePassengers để cảnh báo an ninh hàng không (PPBM).
 */
public record FlightCloseResponse(
        String flightId,
        String flightNumber,
        LocalDate flightDate,
        String from,
        String to,
        String aircraftCode,
        String gate,
        LocalDateTime departureTime,
        boolean closed,
        LocalDateTime flightClosedAt,
        String flightClosedBy,
        boolean blockedByBaggage,
        String message,
        List<CheckInTicketDTO> unloadedBaggagePassengers,
        int totalBooked,
        int totalCheckedIn,
        int totalBoarded,
        int totalNoShow,
        int totalBaggagePieces,
        double totalBaggageWeightKg,
        long totalExcessBaggageFee,
        int specialServiceCount,
        List<CheckInTicketDTO> manifest) {
}
