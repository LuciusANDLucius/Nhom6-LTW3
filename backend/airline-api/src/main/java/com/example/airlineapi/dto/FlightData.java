package com.example.airlineapi.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Một chuyến bay theo dữ liệu của hãng.
 * - flightId ổn định theo (số hiệu, ngày bay gốc) để bên nhận cập nhật đúng chuyến khi hãng đổi giờ.
 * - status: SCHEDULED | DELAYED | CANCELLED.
 * - publishStatus: DRAFT (nháp nội bộ, chưa mở bán lên Sàn) | PUBLISHED (đã phát hành).
 * - delayCode: WEATHER | TECHNICAL | ATC | ROTATIONAL | OPERATIONAL.
 * - actualDepartureTime (ATD) / actualArrivalTime (ATA): giờ cất/hạ cánh thực tế.
 * - flightClosed: đã chốt chuyến tại cửa khởi hành hay chưa.
 */
public record FlightData(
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
        List<String> nextAllowedPhases) {
}
