package com.example.airlineapi.config;

import com.example.airlineapi.model.AirlineUser;
import com.example.airlineapi.repository.AirlineUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Tạo sẵn bộ tài khoản mẫu theo từng vai trò của hãng bay nếu email chưa tồn tại:
 * - AIRLINE_ADMIN: toàn quyền quản trị hãng, tài khoản, điều hành bay, check-in và chaos.
 * - FLIGHT_OPERATOR: điều hành lịch bay, hoãn/hủy chuyến, cập nhật tiến trình khai thác.
 * - CHECKIN_STAFF: nhân viên quầy check-in của hãng (xử lý thủ tục và thẻ lên máy bay).
 */
@Component
public class AirlineUserSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AirlineUserSeeder.class);

    private final AirlineUserRepository repository;

    @Value("${airline-api.admin.email:admin@vivuair.vn}")
    private String adminEmail;

    @Value("${airline-api.admin.password:airline123}")
    private String adminPassword;

    @Value("${airline-api.operator.email:operator@vivuair.vn}")
    private String operatorEmail;

    @Value("${airline-api.operator.password:operator123}")
    private String operatorPassword;

    @Value("${airline-api.checkin.email:checkin@vivuair.vn}")
    private String checkinEmail;

    @Value("${airline-api.checkin.password:checkin123}")
    private String checkinPassword;

    public AirlineUserSeeder(AirlineUserRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(ApplicationArguments args) {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        seedIfMissing(adminEmail, adminPassword, "Quản trị hãng Vi Vu Air", AirlineUser.ROLE_ADMIN, encoder);
        seedIfMissing(operatorEmail, operatorPassword, "Điều hành khai thác bay", AirlineUser.ROLE_OPERATOR, encoder);
        seedIfMissing(checkinEmail, checkinPassword, "Nhân viên thủ tục Check-in", AirlineUser.ROLE_CHECKIN, encoder);
    }

    private void seedIfMissing(String email, String rawPassword, String fullName, String role,
                               BCryptPasswordEncoder encoder) {
        String normalized = email.trim().toLowerCase();
        if (repository.findByEmail(normalized).isPresent()) {
            return;
        }
        repository.save(new AirlineUser(normalized, encoder.encode(rawPassword), fullName, role));
        log.info("Đã tạo tài khoản hãng bay mẫu [{}]: {}", role, normalized);
    }
}
