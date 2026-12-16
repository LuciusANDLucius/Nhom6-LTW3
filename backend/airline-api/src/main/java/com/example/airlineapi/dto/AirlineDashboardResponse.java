package com.example.airlineapi.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Dữ liệu Dashboard tổng quan của Cổng quản trị Hãng bay (GET /v1/admin/dashboard).
 */
public record AirlineDashboardResponse(
        LocalDate date,
        String month,
        int fleetSize,
        int staffCount,
        DayMetrics daily,
        MonthMetrics monthly,
        CheckInStats checkInStats,
        List<PhaseCount> operationPhases,
        List<AircraftSummary> fleet,
        List<RouteStat> topRoutes,
        List<AuditEntry> recentAudit) {

    public record DayMetrics(
            int totalFlights,
            int scheduled,
            int delayed,
            int cancelled,
            double onTimeRate,
            int avgDelayMinutes) {}

    public record MonthMetrics(
            int totalFlights,
            int scheduled,
            int delayed,
            int cancelled,
            double onTimeRate,
            double totalFlightHours,
            int activeDays) {}

    public record CheckInStats(
            int totalActiveTickets,
            int notCheckedIn,
            int checkedIn,
            int boarded,
            int totalCheckedBaggage) {}

    public record PhaseCount(
            String phase,
            String label,
            int count) {}

    public record RouteStat(
            String route,
            int totalFlights,
            int delayedFlights,
            int cancelledFlights,
            double onTimeRate) {}
}
