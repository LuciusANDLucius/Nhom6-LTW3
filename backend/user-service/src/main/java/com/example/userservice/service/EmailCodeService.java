package com.example.userservice.service;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.util.Optional;

/**
 * Mã 6 số gửi qua email, lưu dạng băm trong Redis và tự hết hạn.
 * Mỗi mã nhập sai tối đa 5 lần; mỗi tài khoản cách 60 giây mới lấy được mã mới và tối đa 5 mã mỗi giờ.
 */
@Service
public class EmailCodeService {
    public enum Purpose { VERIFY_EMAIL, RESET_PASSWORD }

    public static final int TTL_MINUTES = 10;
    private static final Duration RESEND_AFTER = Duration.ofSeconds(60);
    private static final int MAX_PER_HOUR = 5;
    private static final int MAX_ATTEMPTS = 5;

    private final StringRedisTemplate redis;
    private final PasswordEncoder encoder;
    private final SecureRandom random = new SecureRandom();

    public EmailCodeService(StringRedisTemplate redis, PasswordEncoder encoder) {
        this.redis = redis;
        this.encoder = encoder;
    }

    // Rỗng nếu tài khoản xin mã quá nhanh hoặc quá nhiều
    public Optional<String> issue(Purpose purpose, Long userId) {
        String key = key(purpose, userId);
        if (!Boolean.TRUE.equals(redis.opsForValue().setIfAbsent(key + ":cooldown", "1", RESEND_AFTER))) {
            return Optional.empty();
        }
        redis.opsForValue().setIfAbsent(key + ":count", "0", Duration.ofHours(1));
        Long issued = redis.opsForValue().increment(key + ":count");
        if (issued != null && issued > MAX_PER_HOUR) {
            return Optional.empty();
        }
        String code = String.format("%06d", random.nextInt(1_000_000));
        redis.delete(key + ":attempts");
        redis.opsForValue().set(key, encoder.encode(code), Duration.ofMinutes(TTL_MINUTES));
        return Optional.of(code);
    }

    // Đúng thì mã bị xóa ngay nên chỉ dùng được một lần
    public boolean consume(Purpose purpose, Long userId, String code) {
        String key = key(purpose, userId);
        String hash = redis.opsForValue().get(key);
        if (hash == null || code == null) {
            return false;
        }
        // Đếm trước khi so sánh để gửi nhiều yêu cầu cùng lúc cũng không vượt được giới hạn
        redis.opsForValue().setIfAbsent(key + ":attempts", "0", Duration.ofMinutes(TTL_MINUTES));
        Long attempts = redis.opsForValue().increment(key + ":attempts");
        if (attempts == null || attempts > MAX_ATTEMPTS) {
            redis.delete(key);
            return false;
        }
        return encoder.matches(code.trim(), hash) && Boolean.TRUE.equals(redis.delete(key));
    }

    private String key(Purpose purpose, Long userId) {
        return "email-code:" + purpose + ":" + userId;
    }
}
