package com.example.airlineapi.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Tự động chuẩn hóa các cột cũ trên airline_db khi nâng cấp từ phiên bản trước
 * (không làm mất dữ liệu đang có trong Docker volume MySQL).
 */
@Component
@Order(0)
public class AirlineSchemaMigrationRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AirlineSchemaMigrationRunner.class);
    private final JdbcTemplate jdbcTemplate;

    public AirlineSchemaMigrationRunner(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        List<String> statements = List.of(
                "ALTER TABLE airline_checkins MODIFY COLUMN seat_number VARCHAR(10) NULL",
                "UPDATE airline_users SET status = 'ACTIVE' WHERE status IS NULL OR status = ''",
                "UPDATE airline_users SET station_code = 'ALL' WHERE station_code IS NULL OR station_code = ''",
                "UPDATE flights SET publish_status = 'PUBLISHED' WHERE publish_status IS NULL OR publish_status = ''",
                "UPDATE flights SET flight_closed = 0 WHERE flight_closed IS NULL",
                "UPDATE airline_checkins SET checked_baggage_weight_kg = 0 WHERE checked_baggage_weight_kg IS NULL",
                "UPDATE airline_checkins SET baggage_allowance_kg = 0 WHERE baggage_allowance_kg IS NULL",
                "UPDATE airline_checkins SET excess_baggage_fee = 0 WHERE excess_baggage_fee IS NULL",
                "UPDATE airline_checkins SET special_service_code = 'NONE' WHERE special_service_code IS NULL OR special_service_code = ''",
                "UPDATE airline_checkins SET baggage_offloaded = 0 WHERE baggage_offloaded IS NULL"
        );
        for (String sql : statements) {
            try {
                jdbcTemplate.execute(sql);
            } catch (RuntimeException e) {
                log.debug("Bỏ qua câu lệnh migrate '{}': {}", sql, e.getMessage());
            }
        }
    }
}
