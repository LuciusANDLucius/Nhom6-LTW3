package com.example.userservice.controller;

import com.example.userservice.dto.AuthResponse;
import com.example.userservice.dto.LoginRequest;
import com.example.userservice.dto.RegisterRequest;
import com.example.userservice.dto.UserDTO;
import com.example.userservice.exception.ForbiddenException;
import com.example.userservice.exception.UnauthorizedException;
import com.example.userservice.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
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
}
