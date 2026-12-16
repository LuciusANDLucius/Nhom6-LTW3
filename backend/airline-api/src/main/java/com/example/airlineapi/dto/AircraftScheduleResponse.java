package com.example.airlineapi.dto;

import java.time.LocalDate;
import java.util.List;

// Lịch chặng hằng ngày của 1 máy bay cụ thể (kèm thông tin delay và tiến trình đang khai thác)
public record AircraftScheduleResponse(
        String aircraftCode,
        String aircraftType,
        LocalDate date,
        int totalLegs,
        int delayedLegs,
        int cancelledLegs,
        String activeFlightNumber,
        String activeOperationPhase,
        String activeOperationPhaseLabel,
        List<FlightData> legs) {
}
