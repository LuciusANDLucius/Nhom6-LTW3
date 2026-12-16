package com.example.airlineapi.dto;

// Thông tin tóm tắt 1 máy bay trong đội bay của hãng
public record AircraftSummary(
        String aircraftCode,
        String aircraftType,
        String homeBase,
        String status,
        int legsOnDate,
        int delayedLegs,
        String currentFlightNumber,
        String currentRoute,
        String currentOperationPhase,
        String currentOperationPhaseLabel) {
}
