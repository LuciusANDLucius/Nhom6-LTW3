package com.example.airlineapi.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Lịch trình hằng tháng của 1 máy bay cụ thể (VD: VN-A601 trong tháng 2027-01),
 * gom nhóm từng ngày kèm thống kê tổng số chặng, giờ bay, delay, hủy và tỉ lệ đúng giờ.
 */
public record AircraftMonthlyScheduleResponse(
        String aircraftCode,
        String aircraftType,
        String homeBase,
        String month,              // YYYY-MM
        LocalDate monthStart,
        LocalDate monthEnd,
        int totalDaysWithFlights,
        int totalLegs,
        int scheduledLegs,
        int delayedLegs,
        int cancelledLegs,
        double onTimeRate,
        long totalFlightMinutes,
        double totalFlightHours,
        List<DailySchedule> days) {

    public record DailySchedule(
            LocalDate date,
            String dayOfWeek,
            int totalLegs,
            int delayedLegs,
            int cancelledLegs,
            long totalFlightMinutes,
            String routesSummary,
            List<FlightData> legs) {
    }
}
