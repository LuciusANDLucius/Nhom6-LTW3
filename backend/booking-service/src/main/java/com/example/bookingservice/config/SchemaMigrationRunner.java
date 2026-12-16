package com.example.bookingservice.config;

import com.example.bookingservice.service.VoucherService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Đảm bảo cột seat_id và seat_number trong bảng passengers cho phép NULL
 * và khởi tạo bộ voucher mẫu nếu bảng vouchers còn trống.
 */
@Component
public class SchemaMigrationRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(SchemaMigrationRunner.class);
    private final JdbcTemplate jdbcTemplate;
    private final VoucherService voucherService;

    public SchemaMigrationRunner(JdbcTemplate jdbcTemplate, VoucherService voucherService) {
        this.jdbcTemplate = jdbcTemplate;
        this.voucherService = voucherService;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbcTemplate.execute("ALTER TABLE passengers MODIFY COLUMN seat_id BIGINT NULL");
            jdbcTemplate.execute("ALTER TABLE passengers MODIFY COLUMN seat_number VARCHAR(10) NULL");
        } catch (RuntimeException e) {
            log.debug("Bỏ qua migrate bảng passengers: {}", e.getMessage());
        }
        try {
            voucherService.seedDefaultsIfEmpty();
        } catch (RuntimeException e) {
            log.warn("Không thể khởi tạo voucher mẫu: {}", e.getMessage());
        }
    }
}
