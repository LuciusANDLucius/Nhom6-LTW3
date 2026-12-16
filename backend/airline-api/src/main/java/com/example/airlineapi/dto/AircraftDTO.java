package com.example.airlineapi.dto;

import com.example.airlineapi.model.AircraftRecord;

import java.time.LocalDateTime;

public record AircraftDTO(
        Long id,
        String code,
        String aircraftType,
        String homeBase,
        int businessSeats,
        int economySeats,
        int totalSeats,
        String status,
        String note,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {

    public static AircraftDTO from(AircraftRecord r) {
        return new AircraftDTO(
                r.getId(),
                r.getCode(),
                r.getAircraftType(),
                r.getHomeBase(),
                r.getBusinessSeats(),
                r.getEconomySeats(),
                r.getBusinessSeats() + r.getEconomySeats(),
                r.getStatus(),
                r.getNote(),
                r.getCreatedAt(),
                r.getUpdatedAt());
    }
}
