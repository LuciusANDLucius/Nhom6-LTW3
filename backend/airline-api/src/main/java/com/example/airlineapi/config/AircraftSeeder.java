package com.example.airlineapi.config;

import com.example.airlineapi.model.AircraftRecord;
import com.example.airlineapi.repository.AircraftRepository;
import com.example.airlineapi.service.FlightGenerator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Nạp danh sách 6 tàu bay mặc định của hãng vào bảng aircraft nếu chưa tồn tại.
 */
@Component
@Order(1)
public class AircraftSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AircraftSeeder.class);

    private final AircraftRepository repository;
    private final FlightGenerator generator;

    public AircraftSeeder(AircraftRepository repository, FlightGenerator generator) {
        this.repository = repository;
        this.generator = generator;
    }

    @Override
    public void run(ApplicationArguments args) {
        int created = 0;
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
                created++;
            }
        }
        if (created > 0) {
            log.info("Đã khởi tạo {} tàu bay mặc định trong bảng aircraft", created);
        }
    }
}
