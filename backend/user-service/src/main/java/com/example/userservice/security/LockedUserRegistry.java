package com.example.userservice.security;

import com.example.userservice.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Ghi tài khoản bị khóa vào Redis (khóa user-locked:{id}) để api-gateway chặn luôn token còn hạn của người đó.
 * Khóa tự hết hạn sau đúng thời gian sống của token: sau mốc này mọi token cũ đã hết hạn, còn đăng nhập mới thì
 * user-service đã chặn vì status = LOCKED.
 * Redis lỗi thì chỉ ghi log: việc khóa trong DB vẫn thành công, gateway tạm thời không chặn được token cũ.
 */
@Component
public class LockedUserRegistry {
    public static final String KEY_PREFIX = "user-locked:";
    public static final String VALID_AFTER_PREFIX = "token-valid-after:";
    private static final Logger log = LoggerFactory.getLogger(LockedUserRegistry.class);

    private final StringRedisTemplate redis;
    private final UserRepository repository;
    private final Duration ttl;

    public LockedUserRegistry(StringRedisTemplate redis, UserRepository repository,
                              @Value("${jwt.expiration-ms}") long expirationMs) {
        this.redis = redis;
        this.repository = repository;
        this.ttl = Duration.ofMillis(expirationMs);
    }

    public void markLocked(Long userId) {
        try {
            redis.opsForValue().set(KEY_PREFIX + userId, "LOCKED", ttl);
        } catch (RuntimeException e) {
            log.warn("Không ghi được trạng thái khóa của user {} vào Redis: {}", userId, e.getMessage());
        }
    }

    public void markActive(Long userId) {
        try {
            redis.delete(KEY_PREFIX + userId);
        } catch (RuntimeException e) {
            log.warn("Không xóa được trạng thái khóa của user {} trong Redis: {}", userId, e.getMessage());
        }
    }

    // Sau khi đổi mật khẩu: api-gateway từ chối mọi token phát hành trước thời điểm này
    public void revokeOldTokens(Long userId) {
        try {
            redis.opsForValue().set(VALID_AFTER_PREFIX + userId,
                    String.valueOf(System.currentTimeMillis() / 1000), ttl);
        } catch (RuntimeException e) {
            log.warn("Không thu hồi được token cũ của user {} trong Redis: {}", userId, e.getMessage());
        }
    }

    // Khởi động lại (hoặc Redis bị xóa dữ liệu): nạp lại các tài khoản đang LOCKED trong DB
    @EventListener(ApplicationReadyEvent.class)
    public void syncLockedUsers() {
        repository.findAll().stream()
                .filter(u -> "LOCKED".equals(u.getStatus()))
                .forEach(u -> markLocked(u.getId()));
    }
}
