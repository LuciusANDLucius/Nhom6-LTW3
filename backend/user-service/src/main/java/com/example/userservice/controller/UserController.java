package com.example.userservice.controller;

import com.example.userservice.dto.AdminUserRequest;
import com.example.userservice.dto.AuthResponse;
import com.example.userservice.dto.LoginRequest;
import com.example.userservice.dto.RegisterRequest;
import com.example.userservice.dto.ResetPasswordRequest;
import com.example.userservice.dto.UserDTO;
import com.example.userservice.exception.ForbiddenException;
import com.example.userservice.exception.UnauthorizedException;
import com.example.userservice.service.AccountEmailService;
import com.example.userservice.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService service;

    private final AccountEmailService accountEmailService;

    public UserController(UserService service, AccountEmailService accountEmailService) {
        this.service = service;
        this.accountEmailService = accountEmailService;
    }

    @GetMapping
    public List<UserDTO> getAll(@RequestHeader(value = "X-User-Role", required = false) String role) {
        if (!"ADMIN".equals(role)) {
            throw new ForbiddenException("Chỉ quản trị viên mới được xem danh sách người dùng!");
        }
        return service.getAll();
    }

    @GetMapping("/{id}")
    public UserDTO getById(@PathVariable Long id,
                           @RequestHeader(value = "X-User-Id", required = false) Long requesterId,
                           @RequestHeader(value = "X-User-Role", required = false) String role) {
        if (requesterId == null) {
            throw new UnauthorizedException("Vui lòng đăng nhập để xem hồ sơ!");
        }
        if (!"ADMIN".equals(role) && !id.equals(requesterId)) {
            throw new ForbiddenException("Bạn chỉ được xem thông tin của chính mình!");
        }
        return service.getById(id);
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@RequestBody RegisterRequest request) {
        return service.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@RequestBody LoginRequest request) {
        return service.login(request.getEmail(), request.getPassword());
    }

    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword(@RequestBody Map<String, String> body) {
        accountEmailService.forgotPassword(body.get("email"));
        return Map.of("message", "Nếu email đã đăng ký, mã xác nhận sẽ được gửi trong ít phút.");
    }

    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(@RequestBody ResetPasswordRequest request) {
        accountEmailService.resetPassword(request);
        return Map.of("message", "Đã đổi mật khẩu. Vui lòng đăng nhập lại.");
    }

    @GetMapping("/email-verification/status")
    public Map<String, Boolean> emailStatus() {
        return Map.of("enabled", accountEmailService.isMailEnabled());
    }

    @PostMapping("/email-verification/send")
    public Map<String, String> sendVerification(@RequestHeader("X-User-Id") Long userId) {
        accountEmailService.sendVerification(userId);
        return Map.of("message", "Đã gửi mã xác minh.");
    }

    @PostMapping("/email-verification")
    public UserDTO verifyEmail(@RequestHeader("X-User-Id") Long userId, @RequestBody Map<String, String> body) {
        return accountEmailService.verify(userId, body.get("code"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserDTO createByAdmin(@RequestHeader(value = "X-User-Role", required = false) String role,
                                 @RequestBody AdminUserRequest request) {
        if (!"ADMIN".equals(role)) {
            throw new ForbiddenException("Chỉ quản trị viên mới được thêm người dùng!");
        }
        return service.createByAdmin(request);
    }

    @PatchMapping("/{id}/status")
    public UserDTO updateStatusByAdmin(@PathVariable Long id,
                                       @RequestHeader(value = "X-User-Id", required = false) Long requesterId,
                                       @RequestHeader(value = "X-User-Role", required = false) String role,
                                       @RequestBody Map<String, String> body) {
        if (!"ADMIN".equals(role)) {
            throw new ForbiddenException("Chỉ quản trị viên mới được khóa hoặc mở khóa tài khoản!");
        }
        String status = body == null ? null : body.get("status");
        return service.updateStatusByAdmin(id, status, requesterId);
    }
}
