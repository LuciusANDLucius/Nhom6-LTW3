package com.example.flightservice.service;

import com.example.flightservice.model.Airport;
import com.example.flightservice.model.Flight;
import com.example.flightservice.provider.FlightData;
import com.example.flightservice.provider.RestFlightDataProvider;
import com.example.flightservice.provider.SampleFlightDataProvider;
import com.example.flightservice.repository.AirportRepository;
import com.example.flightservice.repository.FlightRepository;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Kéo lịch bay từ airline-api về flight_db (chạy lúc khởi động và định kỳ), rồi chỉ phục vụ tìm chuyến / đặt vé từ flight_db.
 * Quy tắc:
 * - Khóa nhận diện chuyến: externalId (do hãng cấp); chưa có thì khớp theo (số hiệu, ngày bay).
 * - Chuyến mới: tạo kèm 60 ghế. Chuyến đã có: chỉ cập nhật giờ, giá, trạng thái, KHÔNG đụng vào ghế.
 * - Không bao giờ xóa chuyến (chuyến đã có vé vẫn phải còn).
 * - Chuyến đã CANCELLED thì giữ nguyên CANCELLED.
 * - airline-api lỗi: giữ dữ liệu cũ; nếu flight_db còn trống thì dùng dữ liệu mẫu dự phòng.
 */
@Service
public class FlightSyncService {
    private static final Logger log = LoggerFactory.getLogger(FlightSyncService.class);
    private static final Set<String> VALID_STATUSES = Set.of("SCHEDULED", "DELAYED", "CANCELLED");

    private final RestFlightDataProvider restProvider;
    private final SampleFlightDataProvider sampleProvider;
    private final FlightRepository flightRepository;
    private final AirportRepository airportRepository;
    private final FlightService flightService;
    private final ScenarioSeatRules seatRules;
    private final PricingPolicyService pricingPolicyService;
    private final CircuitBreakerRegistry circuitBreakerRegistry;

    @Value("${flight.provider.mode:rest}")
    private String mode;

    @Value("${flight.sync.days:14}")
    private int days;

    private volatile SyncResult last = null;

    public FlightSyncService(RestFlightDataProvider restProvider, SampleFlightDataProvider sampleProvider,
                             FlightRepository flightRepository, AirportRepository airportRepository,
                             FlightService flightService, ScenarioSeatRules seatRules,
                             PricingPolicyService pricingPolicyService,
                             CircuitBreakerRegistry circuitBreakerRegistry) {
        this.restProvider = restProvider;
        this.sampleProvider = sampleProvider;
        this.flightRepository = flightRepository;
        this.airportRepository = airportRepository;
        this.flightService = flightService;
        this.seatRules = seatRules;
        this.pricingPolicyService = pricingPolicyService;
        this.circuitBreakerRegistry = circuitBreakerRegistry;
    }

    /** Kết quả một lần đồng bộ, trả cho admin xem. */
    public static class SyncResult {
        public final LocalDateTime time = LocalDateTime.now();
        public final String mode;
        public final String source;      // AIRLINE_API | SCENARIO | KHONG_DONG_BO
        public final String message;
        public final int created;
        public final int updated;
        public final int skipped;
        public final String circuitBreaker;

        SyncResult(String mode, String source, String message, int created, int updated, int skipped, String circuit) {
            this.mode = mode;
            this.source = source;
            this.message = message;
            this.created = created;
            this.updated = updated;
            this.skipped = skipped;
            this.circuitBreaker = circuit;
        }
    }

    public SyncResult lastResult() {
        return last;
    }

    public String circuitState() {
        return circuitBreakerRegistry.circuitBreaker("airlineApi").getState().name();
    }

    // Kéo định kỳ (mặc định 15 phút). Lần đầu chạy ngay lúc khởi động (DataInitializer).
    @Scheduled(fixedDelayString = "${flight.sync.interval-ms:900000}",
            initialDelayString = "${flight.sync.interval-ms:900000}")
    public void scheduledSync() {
        try {
            sync();
        } catch (RuntimeException e) {
            log.error("Lỗi khi đồng bộ định kỳ lịch bay", e);
        }
    }

    public synchronized SyncResult sync() {
        LocalDate from = LocalDate.now();
        LocalDate to = from.plusDays(days - 1);
        List<FlightData> data;
        String source;
        String message;

        if ("sample".equalsIgnoreCase(mode)) {
            data = sampleProvider.fetch(from, to);
            source = sampleProvider.sourceName();
            message = "Chế độ sample: dùng dữ liệu mẫu cục bộ";
        } else {
            try {
                data = restProvider.fetch(from, to);
                source = restProvider.sourceName();
                message = "Kéo từ airline-api thành công";
            } catch (RuntimeException e) {
                // Chỉ ghi tên loại lỗi: CallNotPermittedException = mạch đang mở, ResourceAccessException = hết giờ / không kết nối
                log.warn("Không kéo được lịch bay từ airline-api ({})", e.getClass().getSimpleName());
                if (flightRepository.countByDepartureTimeAfter(LocalDateTime.now()) > 0) {
                    last = new SyncResult(mode, "KHONG_DONG_BO",
                            "airline-api không dùng được (" + e.getClass().getSimpleName() + "), giữ nguyên dữ liệu cũ",
                            0, 0, 0, circuitState());
                    return last;
                }
                data = sampleProvider.fetch(from, to);
                source = sampleProvider.sourceName();
                message = "airline-api không dùng được và flight_db còn trống nên dùng dữ liệu mẫu dự phòng";
            }
        }

        int[] counts = upsert(data, source);
        flightService.evictSearchCache();
        last = new SyncResult(mode, source, message, counts[0], counts[1], counts[2], circuitState());
        log.info("Đồng bộ lịch bay [{}]: tạo {}, cập nhật {}, bỏ qua {}", source, counts[0], counts[1], counts[2]);
        return last;
    }

    /**
     * Kéo bổ sung lịch bay cho một ngày cụ thể nếu ngày đó chưa có chuyến nào trong flight_db
     * (ví dụ khách tìm kiếm hoặc đổi vé sang ngày xa tới 10/02/2027). Lỗi airline-api thì bỏ qua êm.
     */
    public void ensureDateSynced(LocalDate date) {
        if (date == null || date.isBefore(LocalDate.now()) || "sample".equalsIgnoreCase(mode)) {
            return;
        }
        if (flightRepository.countByDepartureTimeBetween(date.atStartOfDay(), date.plusDays(1).atStartOfDay()) > 0) {
            return;
        }
        try {
            List<FlightData> fetched = restProvider.fetch(date, date);
            if (!fetched.isEmpty()) {
                synchronized (this) {
                    upsert(fetched, restProvider.sourceName());
                }
                flightService.evictSearchCache();
            }
        } catch (RuntimeException e) {
            log.debug("Không kéo bổ sung được ngày {} từ airline-api: {}", date, e.getClass().getSimpleName());
        }
    }

    /**
     * Áp dụng ngay một chuyến do hãng vừa tạo hoặc đổi giá/giờ/tiến trình (sự kiện flight.upserted).
     */
    public synchronized int[] applyAirlineEvent(FlightData flight) {
        int[] counts = upsert(List.of(flight), restProvider.sourceName());
        flightService.evictSearchCache();
        return counts;
    }

    // Trả về {số chuyến tạo mới, số chuyến cập nhật, số chuyến bỏ qua}
    private int[] upsert(List<FlightData> data, String source) {
        Map<String, Airport> airports = new HashMap<>();
        airportRepository.findAll().forEach(a -> airports.put(a.getCode(), a));

        int created = 0, updated = 0, skipped = 0;
        LocalDateTime now = LocalDateTime.now();

        for (FlightData f : data) {
            Airport dep = airports.get(f.from());
            Airport arr = airports.get(f.to());
            String status = f.status() == null ? "" : f.status().trim().toUpperCase();
            if (dep == null || arr == null || f.baseFare() <= 0 || !VALID_STATUSES.contains(status)
                    || f.departureTime() == null || f.arrivalTime() == null) {
                skipped++;
                continue;
            }

            Flight flight = flightRepository.findByExternalId(f.flightId()).orElse(null);
            if (flight == null) {
                LocalDate day = f.departureTime().toLocalDate();
                List<Flight> sameDay = flightRepository.findByFlightNumberAndDepartureTimeBetween(
                        f.flightNumber(), day.atStartOfDay(), day.plusDays(1).atStartOfDay());
                if (!sameDay.isEmpty()) {
                    flight = sameDay.get(0);
                }
            }

            if (flight == null) {
                if (f.departureTime().isBefore(now)) {
                    skipped++;   // chuyến mới nhưng đã cất cánh thì không tạo
                    continue;
                }
                Flight created1 = new Flight();
                fill(created1, f, dep, arr, status, source);
                Flight saved = flightService.create(created1);   // tạo kèm 60 ghế
                seatRules.applyToNewFlight(saved);
                created++;
            } else {
                // Chuyến đã hủy là trạng thái cuối, không đổi lại
                String keepStatus = "CANCELLED".equals(flight.getStatus()) ? "CANCELLED" : status;
                fill(flight, f, dep, arr, keepStatus, source);
                flightRepository.save(flight);
                updated++;
            }
        }
        return new int[]{created, updated, skipped};
    }

    private void fill(Flight flight, FlightData f, Airport dep, Airport arr, String status, String source) {
        flight.setExternalId(f.flightId());
        flight.setFlightNumber(f.flightNumber());
        flight.setAirline(f.airline() == null || f.airline().isBlank() ? "Vi Vu Air" : f.airline());
        flight.setDepartureAirportId(dep.getId());
        flight.setArrivalAirportId(arr.getId());
        flight.setDepartureTime(f.departureTime());
        flight.setArrivalTime(f.arrivalTime());
        BigDecimal airlineFare = BigDecimal.valueOf(f.baseFare());
        flight.setAirlineBaseFare(airlineFare);
        // Sàn quyết định giá bán: nếu admin sàn đã ấn định platformPrice riêng thì giữ nguyên, ngược lại tính theo % của sàn
        if (flight.getPlatformPrice() != null) {
            flight.setPrice(flight.getPlatformPrice());
        } else {
            flight.setPrice(pricingPolicyService.getCurrent().computePlatformFare(airlineFare));
        }
        flight.setStatus(status);
        flight.setStatusReason(f.statusReason());
        flight.setSource(source);
        flight.setAircraftCode(f.aircraftCode());
        flight.setAircraftType(f.aircraftType());
        flight.setLegSequence(f.legSequence());
        flight.setGate(f.gate());
        flight.setDelayMinutes(f.delayMinutes());
        flight.setOperationPhase(f.operationPhase() != null ? f.operationPhase()
                : ("CANCELLED".equals(status) ? "CANCELLED" : "SCHEDULED"));
        flight.setOperationNote(f.operationNote());
    }
}
