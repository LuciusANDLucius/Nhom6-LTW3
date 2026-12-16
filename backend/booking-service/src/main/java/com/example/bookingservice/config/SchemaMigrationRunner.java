package com.example.bookingservice.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Đảm bảo cột seat_id và seat_number trong bảng passengers cho phép NULL
 * (hỗ trợ trường hợp khách không chọn ghế khi đặt vé, để đến lúc Check-in mới chọn).
 */
@Component
public class SchemaMigrationRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(SchemaMigrationRunner.class);
    private final JdbcTemplate jdbcTemplate;

    public SchemaMigrationRunner(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbcTemplate.execute("ALTER TABLE passengers MODIFY COLUMN seat_id BIGINT NULL");
            jdbcTemplate.execute("ALTER TABLE passengers MODIFY COLUMN seat_number VARCHAR(10) NULL");
        } catch (RuntimeException e) {
            log.debug("Bỏ qua migrate bảng passengers: {}", e.getMessage());
        }
    }
}
