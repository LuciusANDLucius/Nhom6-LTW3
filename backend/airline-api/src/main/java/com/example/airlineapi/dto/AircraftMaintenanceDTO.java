package com.example.airlineapi.dto;

import com.example.airlineapi.model.AircraftMaintenanceRecord;

import java.time.LocalDateTime;

public record AircraftMaintenanceDTO(
        Long id,
        String aircraftCode,
        LocalDateTime startTime,
        LocalDateTime endTime,
        String maintenanceType,
        String note,
        String createdBy,
        LocalDateTime createdAt) {

    public static AircraftMaintenanceDTO from(AircraftMaintenanceRecord r) {
        return new AircraftMaintenanceDTO(
                r.getId(),
                r.getAircraftCode(),
                r.getStartTime(),
                r.getEndTime(),
                r.getMaintenanceType(),
                r.getNote(),
                r.getCreatedBy(),
                r.getCreatedAt());
    }
}
