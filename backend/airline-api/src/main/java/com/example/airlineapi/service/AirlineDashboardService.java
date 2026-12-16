package com.example.airlineapi.service;

import com.example.airlineapi.dto.AircraftSummary;
import com.example.airlineapi.dto.AirlineDashboardResponse;
import com.example.airlineapi.dto.AirlineDashboardResponse.CheckInStats;
import com.example.airlineapi.dto.AirlineDashboardResponse.DayMetrics;
import com.example.airlineapi.dto.AirlineDashboardResponse.MonthMetrics;
import com.example.airlineapi.dto.AirlineDashboardResponse.PhaseCount;
import com.example.airlineapi.dto.AirlineDashboardResponse.RouteStat;
import com.example.airlineapi.dto.AuditEntry;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.model.CheckInRecord;
import com.example.airlineapi.model.FlightRecord;
import com.example.airlineapi.model.OperationPhase;
import com.example.airlineapi.repository.AirlineUserRepository;
import com.example.airlineapi.repository.CheckInRepository;
import com.example.airlineapi.repository.FlightRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Tổng hợp số liệu Dashboard vận hành cho Cổng quản trị Hãng bay:
 * lịch ngày/tháng, tỉ lệ đúng giờ, tiến trình khai thác bay, thống kê check-in, đội tàu bay và top tuyến.
 */
@Service
public class AirlineDashboardService {
    private final FlightRepository flightRepository;
    private final CheckInRepository checkInRepository;
    private final AirlineUserRepository userRepository;
    private final FlightCatalogService catalogService;
    private final AuditLogService auditLogService;

    public AirlineDashboardService(FlightRepository flightRepository,
                                   CheckInRepository checkInRepository,
                                   AirlineUserRepository userRepository,
                                   FlightCatalogService catalogService,
                                   AuditLogService auditLogService) {
        this.flightRepository = flightRepository;
        this.checkInRepository = checkInRepository;
        this.userRepository = userRepository;
        this.catalogService = catalogService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public AirlineDashboardResponse build(LocalDate date, YearMonth month) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        YearMonth targetMonth = month != null ? month : YearMonth.from(targetDate);

        // 1. Số liệu ngày (chỉ tính chuyến đã PUBLISHED, không tính bản nháp DRAFT)
        List<FlightData> dayFlights = flightRepository.findByFlightDateOrderByDepartureTimeAsc(targetDate)
                .stream().filter(r -> !r.isDraft()).map(FlightRecord::toData).toList();
        int dayTotal = dayFlights.size();
        int dayDelayed = (int) dayFlights.stream().filter(f -> "DELAYED".equals(f.status())).count();
        int dayCancelled = (int) dayFlights.stream().filter(f -> "CANCELLED".equals(f.status())).count();
        int dayScheduled = dayTotal - dayDelayed - dayCancelled;
        double dayOnTime = dayTotal == 0 ? 100.0 : round1((dayScheduled * 100.0) / dayTotal);
        int avgDelay = dayDelayed == 0 ? 0 : (int) Math.round(
                dayFlights.stream().filter(FlightData::delayed).mapToInt(FlightData::delayMinutes).average().orElse(0));

        // 2. Phân bố tiến trình khai thác trong ngày
        Map<String, Integer> phaseMap = new LinkedHashMap<>();
        for (OperationPhase op : OperationPhase.values()) {
            phaseMap.put(op.name(), 0);
        }
        for (FlightData f : dayFlights) {
            phaseMap.merge(f.operationPhase(), 1, Integer::sum);
        }
        List<PhaseCount> phases = phaseMap.entrySet().stream()
                .map(e -> new PhaseCount(e.getKey(), OperationPhase.labelOf(e.getKey()), e.getValue()))
                .toList();

        // 3. Số liệu tháng (chỉ tính chuyến đã PUBLISHED)
        LocalDate mStart = targetMonth.atDay(1);
        LocalDate mEnd = targetMonth.atEndOfMonth();
        List<FlightRecord> monthRecords = flightRepository.findByFlightDateBetweenOrderByDepartureTime(mStart, mEnd)
                .stream().filter(r -> !r.isDraft()).toList();
        int mTotal = monthRecords.size();
        int mDelayed = (int) monthRecords.stream().filter(r -> "DELAYED".equals(r.getStatus())).count();
        int mCancelled = (int) monthRecords.stream().filter(r -> "CANCELLED".equals(r.getStatus())).count();
        int mScheduled = mTotal - mDelayed - mCancelled;
        double mOnTime = mTotal == 0 ? 100.0 : round1((mScheduled * 100.0) / mTotal);
        long mMinutes = monthRecords.stream()
                .filter(r -> !"CANCELLED".equals(r.getStatus()))
                .mapToLong(r -> Math.max(0, Duration.between(r.getDepartureTime(), r.getArrivalTime()).toMinutes()))
                .sum();
        int activeDays = (int) monthRecords.stream().map(FlightRecord::getFlightDate).distinct().count();

        // 4. Top tuyến trong tháng
        Map<String, int[]> routeAcc = new LinkedHashMap<>();
        for (FlightRecord r : monthRecords) {
            String key = r.getDepartureAirport() + " → " + r.getArrivalAirport();
            int[] arr = routeAcc.computeIfAbsent(key, k -> new int[3]);
            arr[0]++;
            if ("DELAYED".equals(r.getStatus())) arr[1]++;
            if ("CANCELLED".equals(r.getStatus())) arr[2]++;
        }
        List<RouteStat> topRoutes = routeAcc.entrySet().stream()
                .map(e -> {
                    int tot = e.getValue()[0], del = e.getValue()[1], can = e.getValue()[2];
                    double otp = tot == 0 ? 100.0 : round1(((tot - del - can) * 100.0) / tot);
                    return new RouteStat(e.getKey(), tot, del, can, otp);
                })
                .sorted(Comparator.comparingInt(RouteStat::totalFlights).reversed())
                .limit(6)
                .toList();

        // 5. Thống kê check-in của hãng trong ngày
        List<CheckInRecord> activeTickets = checkInRepository.findByFlightDateOrderByIdAsc(targetDate).stream()
                .filter(c -> "ACTIVE".equals(c.getTicketStatus()))
                .toList();
        int ciTotal = activeTickets.size();
        int ciBoarded = (int) activeTickets.stream().filter(c -> "BOARDED".equals(c.getCheckinStatus())).count();
        int ciChecked = (int) activeTickets.stream().filter(c -> "CHECKED_IN".equals(c.getCheckinStatus())).count();
        int ciNot = ciTotal - ciBoarded - ciChecked;
        int totalBags = activeTickets.stream().mapToInt(CheckInRecord::getCheckedBaggageCount).sum();

        // 6. Đội tàu bay & nhật ký gần nhất
        List<AircraftSummary> fleet = catalogService.listAircraft(targetDate);
        List<AuditEntry> recentAudit = auditLogService.recent().stream().limit(8).toList();

        return new AirlineDashboardResponse(
                targetDate,
                targetMonth.toString(),
                fleet.size(),
                (int) userRepository.count(),
                new DayMetrics(dayTotal, dayScheduled, dayDelayed, dayCancelled, dayOnTime, avgDelay),
                new MonthMetrics(mTotal, mScheduled, mDelayed, mCancelled, mOnTime, round1(mMinutes / 60.0), activeDays),
                new CheckInStats(ciTotal, ciNot, ciChecked, ciBoarded, totalBags),
                phases,
                fleet,
                topRoutes,
                recentAudit);
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }
}
