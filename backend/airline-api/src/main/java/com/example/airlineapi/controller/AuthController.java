package com.example.airlineapi.controller;

import com.example.airlineapi.model.AirlineUser;
import com.example.airlineapi.repository.AirlineUserRepository;
import com.example.airlineapi.security.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;

// Đăng nhập & xem thông tin phiên của nhân viên hãng bay:
// POST /v1/auth/login {"email","password"} -> {"token","user"}
// GET  /v1/auth/me    (Bearer token)       -> {"id","email","fullName","role","status","stationCode","permissions"}
@RestController
@RequestMapping("/v1/auth")
public class AuthController {
    private final AirlineUserRepository users;
    private final JwtService jwtService;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public AuthController(AirlineUserRepository users, JwtService jwtService) {
        this.users = users;
        this.jwtService = jwtService;
    }

    private static Map<String, Object> userPayload(AirlineUser user) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", user.getId());
        map.put("email", user.getEmail());
        map.put("fullName", user.getFullName());
        map.put("role", user.getRole());
        map.put("status", user.getStatus());
        map.put("stationCode", user.getStationCode());
        map.put("permissions", AirlineUser.permissionsOf(user.getRole()));
        return map;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        String email = body == null ? null : body.get("email");
        String password = body == null ? null : body.get("password");
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cần nhập email và mật khẩu");
        }
        AirlineUser user = users.findByEmail(email.trim().toLowerCase()).orElse(null);
        if (user == null || !encoder.matches(password, user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng");
        }
        if (user.isLocked()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Tài khoản nhân viên đã bị khóa. Vui lòng liên hệ Quản trị hãng (AIRLINE_ADMIN).");
        }
        return Map.of(
                "token", jwtService.generateToken(user),
                "user", userPayload(user));
    }

    @GetMapping("/me")
    public Map<String, Object> me(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Thiếu token đăng nhập");
        }
        Claims claims;
        try {
            claims = jwtService.parse(authHeader.substring(7));
        } catch (JwtException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ hoặc đã hết hạn");
        }
        AirlineUser user = users.findByEmail(claims.getSubject())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Tài khoản không còn tồn tại"));
        if (user.isLocked()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Tài khoản nhân viên đã bị khóa");
        }
        return userPayload(user);
    }
}
