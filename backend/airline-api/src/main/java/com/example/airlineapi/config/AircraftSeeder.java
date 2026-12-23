package com.example.airlineapi.config;

import com.example.airlineapi.model.AircraftMaintenanceRecord;
import com.example.airlineapi.model.AircraftRecord;
import com.example.airlineapi.repository.AircraftMaintenanceRepository;
import com.example.airlineapi.repository.AircraftRepository;
import com.example.airlineapi.service.FlightGenerator;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Nạp 8 tàu bay (4 đội bay nội địa) và 6 lịch bảo dưỡng mẫu từ seed/domestic_dataset.json.
 * Nếu thiếu file seed thì fallback sang danh sách đội bay trong FlightGenerator.
 */
@Component
@Order(1)
public class AircraftSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AircraftSeeder.class);

    private final AircraftRepository repository;
    private final AircraftMaintenanceRepository maintenanceRepository;
    private final FlightGenerator generator;
    private final ObjectMapper objectMapper;

    public AircraftSeeder(AircraftRepository repository,
                          AircraftMaintenanceRepository maintenanceRepository,
                          FlightGenerator generator,
                          ObjectMapper objectMapper) {
        this.repository = repository;
        this.maintenanceRepository = maintenanceRepository;
        this.generator = generator;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(ApplicationArguments args) {
        int createdAc = 0;
        int createdMaint = 0;

        ClassPathResource res = new ClassPathResource("seed/domestic_dataset.json");
        if (res.exists()) {
            try (InputStream is = res.getInputStream()) {
                JsonNode root = objectMapper.readTree(is);
                JsonNode aircraftArr = root.path("aircraft");
                if (aircraftArr.isArray()) {
                    for (JsonNode n : aircraftArr) {
                        String code = n.path("code").asText();
                        if (code.isBlank() || repository.existsByCode(code)) continue;
                        repository.save(new AircraftRecord(
                                code,
                                n.path("aircraft_type").asText("Airbus A321neo"),
                                n.path("home_base").asText("SGN"),
                                n.path("business_seats").asInt(12),
                                n.path("economy_seats").asInt(48),
                                n.path("status").asText(AircraftRecord.STATUS_ACTIVE),
                                n.path("note").isMissingNode() || n.path("note").isNull() ? null : n.path("note").asText()));
                        createdAc++;
                    }
                }
                JsonNode maintArr = root.path("maintenance");
                if (maintArr.isArray()) {
                    for (JsonNode m : maintArr) {
                        String code = m.path("aircraft_code").asText();
                        LocalDateTime start = LocalDateTime.parse(m.path("start_time").asText());
                        LocalDateTime end = LocalDateTime.parse(m.path("end_time").asText());
                        List<AircraftMaintenanceRecord> existing =
                                maintenanceRepository.findByAircraftCodeOrderByStartTimeDesc(code);
                        boolean dup = existing.stream().anyMatch(e -> start.equals(e.getStartTime()));
                        if (dup) continue;
                        maintenanceRepository.save(new AircraftMaintenanceRecord(
                                code,
                                start,
                                end,
                                m.path("maintenance_type").asText("A_CHECK"),
                                m.path("note").asText(null),
                                m.path("created_by").asText("admin@vivuair.vn")));
                        createdMaint++;
                    }
                }
            } catch (Exception e) {
                log.warn("Không thể đọc seed/domestic_dataset.json cho đội tàu bay: {}", e.getMessage());
            }
        }

        // Đảm bảo tối thiểu đủ đội tàu trong FlightGenerator nếu DB còn thiếu
        for (FlightGenerator.AircraftSpec spec : generator.fleet()) {
            if (!repository.existsByCode(spec.code())) {
                repository.save(new AircraftRecord(
                        spec.code(),
                        spec.type(),
                        spec.homeBase(),
                        12,
                        48,
                        AircraftRecord.STATUS_ACTIVE,
                        null));
                createdAc++;
            }
        }

        if (createdAc > 0 || createdMaint > 0) {
            log.info("Khởi tạo đội bay nội địa: +{} tàu bay (tổng {}), +{} lịch bảo dưỡng",
                    createdAc, repository.count(), createdMaint);
        }
    }
}
