package com.example.flightservice.provider;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDateTime;

/**
 * Một chuyến bay theo dữ liệu của hãng (airline-api). flightId ổn định theo (số hiệu, ngày bay gốc)
 * nên khi hãng dời giờ thì cập nhật đúng chuyến cũ chứ không tạo chuyến mới.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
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
        int delayMinutes,
        String operationPhase,
        String operationNote) {
}
