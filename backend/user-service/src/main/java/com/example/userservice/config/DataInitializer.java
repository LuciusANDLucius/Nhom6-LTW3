package com.example.userservice.config;

import com.example.userservice.model.User;
import com.example.userservice.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Tự động tạo tài khoản Admin mẫu nếu chưa có dữ liệu trong user_db.
 * Nếu admin cũ còn mật khẩu chưa băm thì băm lại bằng BCrypt.
 */
@Component
public class DataInitializer implements CommandLineRunner {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        User admin = userRepository.findByEmail("admin@flight.com").orElse(null);
        if (admin == null) {
            admin = new User();
            admin.setEmail("admin@flight.com");
            admin.setFullName("Quản trị viên Hệ thống");
            admin.setPhone("0901234567");
            admin.setRole("ADMIN");
            admin.setPassword(passwordEncoder.encode("admin123"));
            userRepository.save(admin);
        } else if (!admin.getPassword().startsWith("$2")) {
            admin.setPassword(passwordEncoder.encode(admin.getPassword()));
            userRepository.save(admin);
        }
    }
}
