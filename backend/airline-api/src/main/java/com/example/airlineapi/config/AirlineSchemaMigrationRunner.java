package com.example.airlineapi.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Đảm bảo cột seat_number trong airline_checkins cho phép NULL
 * để hỗ trợ vé chưa chọn ghế lúc đặt (khách sẽ chọn ghế khi Check-in).
 */
@Component
public class AirlineSchemaMigrationRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AirlineSchemaMigrationRunner.class);
    private final JdbcTemplate jdbcTemplate;

    public AirlineSchemaMigrationRunner(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbcTemplate.execute("ALTER TABLE airline_checkins MODIFY COLUMN seat_number VARCHAR(10) NULL");
        } catch (RuntimeException e) {
            log.debug("Bỏ qua migrate bảng airline_checkins: {}", e.getMessage());
        }
    }
}
