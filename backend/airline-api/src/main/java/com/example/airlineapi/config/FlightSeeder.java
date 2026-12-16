package com.example.airlineapi.config;

import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.model.FlightRecord;
import com.example.airlineapi.repository.FlightRepository;
import com.example.airlineapi.service.FlightGenerator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Nạp lịch bay mẫu theo đội tàu bay vào airline_db: lúc khởi động và mỗi đêm.
 * - Luôn đảm bảo có đủ lịch bay hằng ngày cho tới ít nhất ngày cấu hình seed-until (mặc định 2027-02-10).
 * - Chuyến đã có trong DB thì giữ nguyên thay đổi của admin, chỉ bổ sung trường máy bay/cổng nếu bản ghi cũ còn trống.
 * - Chuyến kịch bản VV9xx chỉ nạp một bộ: bỏ qua nếu số hiệu đó còn chuyến chưa bay.
 */
@Component
public class FlightSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(FlightSeeder.class);

    private final FlightGenerator generator;
    private final FlightRepository repository;

    @Value("${airline-api.seed-days:60}")
    private int seedDays;

    @Value("${airline-api.seed-until:2027-02-10}")
    private String seedUntilStr;

    public FlightSeeder(FlightGenerator generator, FlightRepository repository) {
        this.generator = generator;
        this.repository = repository;
    }

    @Override
    public void run(ApplicationArguments args) {
        seed();
    }

    @Scheduled(cron = "0 10 0 * * *")
    public void nightlyTopUp() {
        seed();
    }

    /** Trả về số chuyến mới được thêm vào DB. */
    public synchronized int seed() {
        LocalDate today = LocalDate.now();
        LocalDate endByDays = today.plusDays(Math.max(1, seedDays) - 1L);
        LocalDate endByDate = parseEndDate(seedUntilStr, endByDays);
        LocalDate endDate = endByDate.isAfter(endByDays) ? endByDate : endByDays;

        LocalDateTime now = LocalDateTime.now();
        int added = 0;
        int updatedMeta = 0;

        for (LocalDate day = today; !day.isAfter(endDate); day = day.plusDays(1)) {
            List<FlightRecord> batch = new ArrayList<>();
            List<FlightRecord> toUpdate = new ArrayList<>();

            for (FlightData f : generator.baseFlightsOn(day)) {
                FlightRecord existing = repository.findByFlightId(f.flightId()).orElse(null);
                if (existing != null) {
                    if (existing.getAircraftCode() == null && f.aircraftCode() != null) {
                        existing.setAircraftCode(f.aircraftCode());
                        existing.setAircraftType(f.aircraftType());
                        existing.setLegSequence(f.legSequence());
                        existing.setGate(f.gate());
                        if (existing.getOperationPhase() == null) {
                            existing.setOperationPhase(f.operationPhase());
                        }
                        toUpdate.add(existing);
                    }
                    continue;
                }
                if (f.flightNumber().startsWith("VV9")
                        && repository.existsByFlightNumberAndDepartureTimeAfter(f.flightNumber(), now)) {
                    continue;
                }
                batch.add(FlightRecord.from(f, day, "SEED"));
            }

            if (!batch.isEmpty()) {
                repository.saveAll(batch);
                added += batch.size();
            }
            if (!toUpdate.isEmpty()) {
                repository.saveAll(toUpdate);
                updatedMeta += toUpdate.size();
            }
        }
        log.info("Nạp lịch bay mẫu tới {} vào airline_db: thêm {} chuyến, bổ sung máy bay {} chuyến, tổng {} chuyến",
                endDate, added, updatedMeta, repository.count());
        return added;
    }

    private LocalDate parseEndDate(String raw, LocalDate fallback) {
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        try {
            return LocalDate.parse(raw.trim());
        } catch (RuntimeException e) {
            return fallback;
        }
    }
}
