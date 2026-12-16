package com.example.airlineapi.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDate;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record BatchCreateFlightResponse(
        int totalRequested,
        int createdCount,
        int skippedCount,
        String publishStatus,
        List<FlightData> flights,
        List<BatchConflict> conflicts,
        String warning) {

    public record BatchConflict(LocalDate date, String reason) {}
}
