package com.example.userservice.service;

import com.example.userservice.dto.ResetPasswordRequest;
import com.example.userservice.dto.UserDTO;
import com.example.userservice.exception.BadRequestException;
import com.example.userservice.exception.UserNotFoundException;
import com.example.userservice.model.User;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.security.LockedUserRegistry;
import com.example.userservice.service.EmailCodeService.Purpose;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.task.TaskExecutor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

// Xác minh email và đặt lại mật khẩu bằng mã gửi qua email
@Service
public class AccountEmailService {
    private static final Logger log = LoggerFactory.getLogger(AccountEmailService.class);
    private static final String INVALID_CODE = "Mã không đúng hoặc đã hết hạn. Vui lòng kiểm tra lại hoặc lấy mã mới!";

    private final UserRepository repository;
    private final EmailCodeService codes;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final LockedUserRegistry lockedUserRegistry;
    private final TaskExecutor taskExecutor;

    public AccountEmailService(UserRepository repository, EmailCodeService codes, EmailService emailService,
                               PasswordEncoder passwordEncoder, LockedUserRegistry lockedUserRegistry,
                               TaskExecutor taskExecutor) {
        this.repository = repository;
        this.codes = codes;
        this.emailService = emailService;
        this.passwordEncoder = passwordEncoder;
        this.lockedUserRegistry = lockedUserRegistry;
        this.taskExecutor = taskExecutor;
    }

    public boolean isMailEnabled() {
        return emailService.isEnabled();
    }

    public void sendVerification(Long userId) {
        requireMailEnabled();
        User user = findUser(userId);
        if (user.isEmailVerified()) {
            throw new BadRequestException("Email này đã được xác minh!");
        }
        String code = codes.issue(Purpose.VERIFY_EMAIL, userId).orElseThrow(() ->
                new BadRequestException("Bạn vừa lấy mã rồi. Vui lòng đợi 60 giây (tối đa 5 mã mỗi giờ)!"));
        send(user, "Xác minh email", code, "Nhập mã này để xác minh email.");
    }

    public UserDTO verify(Long userId, String code) {
        User user = findUser(userId);
        if (!user.isEmailVerified()) {
            if (!codes.consume(Purpose.VERIFY_EMAIL, userId, code)) {
                throw new BadRequestException(INVALID_CODE);
            }
            repository.markEmailVerified(userId);
            user.setEmailVerified(true);
        }
        return UserDTO.from(user);
    }

    // Không cho biết email có tồn tại hay không: mọi trường hợp đều kết thúc như nhau, thư gửi ở luồng khác.
    // Tài khoản ADMIN không đặt lại được bằng email.
    public void forgotPassword(String email) {
        requireMailEnabled();
        if (email == null || email.isBlank()) {
            throw new BadRequestException("Vui lòng nhập email!");
        }
        taskExecutor.execute(() -> repository.findByEmail(email.trim())
                .filter(this::canReset)
                .ifPresent(user -> codes.issue(Purpose.RESET_PASSWORD, user.getId()).ifPresent(code ->
                        send(user, "Đặt lại mật khẩu", code, "Nhập mã này để đặt mật khẩu mới."))));
    }

    public void resetPassword(ResetPasswordRequest request) {
        if (request.newPassword() == null || request.newPassword().length() < 6) {
            throw new BadRequestException("Mật khẩu phải có ít nhất 6 ký tự!");
        }
        User user = request.email() == null ? null : repository.findByEmail(request.email().trim())
                .filter(this::canReset).orElse(null);
        if (user == null || !codes.consume(Purpose.RESET_PASSWORD, user.getId(), request.code())) {
            throw new BadRequestException(INVALID_CODE);
        }
        // Nhận được mã nghĩa là đúng chủ email nên đánh dấu đã xác minh luôn
        repository.resetPassword(user.getId(), passwordEncoder.encode(request.newPassword()));
        lockedUserRegistry.revokeOldTokens(user.getId());
    }

    private boolean canReset(User user) {
        return "USER".equals(user.getRole()) && !"LOCKED".equals(user.getStatus());
    }

    private void send(User user, String subject, String code, String message) {
        String body = message + " Mã có hiệu lực trong " + EmailCodeService.TTL_MINUTES
                + " phút. Nếu quý khách không yêu cầu, hãy bỏ qua email này và không đưa mã cho ai.";
        taskExecutor.execute(() -> {
            try {
                emailService.send(user.getEmail(), subject, "Mã xác nhận", code, body);
                log.info("Đã gửi mã '{}' cho user {}", subject, user.getId());
            } catch (RuntimeException e) {
                log.error("Không gửi được mã '{}' cho user {}: {}", subject, user.getId(), e.getMessage());
            }
        });
    }

    private void requireMailEnabled() {
        if (!emailService.isEnabled()) {
            throw new BadRequestException("Chức năng gửi email đang tắt. Vui lòng thử lại sau!");
        }
    }

    private User findUser(Long userId) {
        return repository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("Không tìm thấy User có id = " + userId));
    }
}
