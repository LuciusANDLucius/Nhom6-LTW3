package com.example.userservice.config;

import com.example.userservice.model.User;
import com.example.userservice.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Tự động tạo tài khoản Admin mẫu và 4 tài khoản khách hàng mẫu cho bộ đơn đặt vé demo.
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
        ensureUser("admin@flight.com", "Quản trị viên Hệ thống", "0901234567", "ADMIN", "admin123");
        ensureUser("khach1@vivuair.vn", "Nguyễn Minh Quân", "0909112233", "USER", "user123");
        ensureUser("khach2@vivuair.vn", "Trần Thị Thu Hà", "0912334455", "USER", "user123");
        ensureUser("khach3@vivuair.vn", "Lê Hoàng Nam", "0988556677", "USER", "user123");
        ensureUser("khach4@vivuair.vn", "Phạm Ngọc Anh", "0934778899", "USER", "user123");
    }

    private void ensureUser(String email, String fullName, String phone, String role, String rawPassword) {
        User u = userRepository.findByEmail(email).orElse(null);
        if (u == null) {
            u = new User();
            u.setEmail(email);
            u.setFullName(fullName);
            u.setPhone(phone);
            u.setRole(role);
            u.setStatus("ACTIVE");
            u.setPassword(passwordEncoder.encode(rawPassword));
            userRepository.save(u);
        } else if (u.getPassword() != null && !u.getPassword().startsWith("$2")) {
            u.setPassword(passwordEncoder.encode(u.getPassword()));
            userRepository.save(u);
        }
    }
}
