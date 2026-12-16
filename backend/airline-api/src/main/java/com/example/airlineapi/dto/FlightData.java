package com.example.airlineapi.dto;

import java.time.LocalDateTime;

/**
 * Một chuyến bay theo dữ liệu của hãng.
 * - flightId ổn định theo (số hiệu, ngày bay gốc) để bên nhận cập nhật đúng chuyến khi hãng đổi giờ.
 * - status: SCHEDULED | DELAYED | CANCELLED.
 * - aircraftCode / aircraftType / legSequence: xác định chặng hằng ngày của từng máy bay cụ thể.
 * - delayed / delayMinutes: cho biết chuyến có bị trễ không và trễ bao nhiêu phút.
 * - operationPhase / operationPhaseLabel: tiến trình đang khai thác (đang nạp nhiên liệu, chuẩn bị cất cánh, đang khởi hành...).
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
        LocalDateTime operationUpdatedAt) {
}
