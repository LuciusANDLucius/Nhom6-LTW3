package com.example.airlineapi.config;

import com.example.airlineapi.model.AirlineUser;
import com.example.airlineapi.security.JwtService;
import com.example.airlineapi.service.ChaosService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * - Giả lập sự cố (chaos) chỉ áp lên /v1/flights/** và /v1/airports/**, KHÔNG áp lên /v1/admin/**, /v1/auth/**, /v1/checkin/** và /v1/health.
 * - /v1/admin/** chấp nhận MỘT trong hai:
 *     1. JWT của nhân viên hãng (header Authorization: Bearer ..., lấy từ /v1/auth/login) với phân quyền rõ theo vai trò:
 *        - AIRLINE_ADMIN: toàn quyền (tài khoản, chaos, lịch bay, tiến trình khai thác, check-in, nhật ký).
 *        - FLIGHT_OPERATOR: điều hành bay (lịch bay, hoãn/hủy, tiến trình khai thác, xem nhật ký).
 *        - CHECKIN_STAFF: nhân viên quầy check-in (xem chuyến bay, xử lý check-in & boarding pass).
 *     2. khóa nội bộ X-Internal-Key (dành cho đồng bộ hệ thống / admin sàn khi được cấp khóa) -> gán quyền AIRLINE_ADMIN.
 * - CORS: cho phép trang web chạy ở localhost gọi trực tiếp airline-api (trang quản trị hãng và trang check-in của hãng).
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {
    /** Tên thuộc tính request chứa email người thao tác. */
    public static final String ACTOR_ATTRIBUTE = "adminActor";
    /** Tên thuộc tính request chứa vai trò người thao tác. */
    public static final String ROLE_ATTRIBUTE = "adminRole";

    private final ChaosService chaosService;
    private final JwtService jwtService;

    @Value("${airline-api.internal-key:}")
    private String internalKey;

    public WebConfig(ChaosService chaosService, JwtService jwtService) {
        this.chaosService = chaosService;
        this.jwtService = jwtService;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/v1/**")
                .allowedOriginPatterns("http://localhost:*", "http://127.0.0.1:*")
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .maxAge(3600);
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                chaosService.apply();
                return true;
            }
        }).addPathPatterns("/v1/flights/**", "/v1/airports/**");

        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
                    return true;   // yêu cầu CORS preflight do trình duyệt gửi
                }
                String role;
                String auth = request.getHeader("Authorization");
                if (auth != null && auth.startsWith("Bearer ")) {
                    role = checkJwt(request, auth.substring(7));
                } else {
                    checkInternalKey(request.getHeader("X-Internal-Key"));
                    role = AirlineUser.ROLE_ADMIN;
                    String actor = request.getHeader("X-Admin-Actor");
                    request.setAttribute(ACTOR_ATTRIBUTE,
                            (actor != null && !actor.isBlank()) ? actor.trim() : "internal-admin");
                    request.setAttribute(ROLE_ATTRIBUTE, role);
                }

                authorize(request.getMethod(), request.getRequestURI(), role);
                return true;
            }
        }).addPathPatterns("/v1/admin/**");
    }

    private String checkJwt(HttpServletRequest request, String token) {
        Claims claims;
        try {
            claims = jwtService.parse(token);
        } catch (JwtException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token không hợp lệ hoặc đã hết hạn");
        }
        String role = claims.get("role", String.class);
        if (role == null || !AirlineUser.VALID_ROLES.contains(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tài khoản không có vai trò hợp lệ trong hệ thống hãng bay");
        }
        request.setAttribute(ACTOR_ATTRIBUTE, claims.getSubject());
        request.setAttribute(ROLE_ATTRIBUTE, role);
        return role;
    }

    /**
     * Phân quyền chi tiết theo vai trò cho toàn bộ API /v1/admin/**.
     */
    private void authorize(String method, String path, String role) {
        if (AirlineUser.ROLE_ADMIN.equals(role)) {
            return;   // AIRLINE_ADMIN có toàn quyền
        }

        // Dashboard tổng quan hãng bay: cả 3 vai trò đều được xem
        if (path.startsWith("/v1/admin/dashboard") && "GET".equalsIgnoreCase(method)) {
            return;
        }

        // Quản lý tài khoản nhân viên & cấu hình chaos: CHỈ AIRLINE_ADMIN
        if (path.startsWith("/v1/admin/users") || path.startsWith("/v1/admin/chaos")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Chỉ vai trò AIRLINE_ADMIN mới được quản lý tài khoản nhân viên hoặc cấu hình hệ thống");
        }

        // Quản lý check-in tại quầy hãng: AIRLINE_ADMIN hoặc CHECKIN_STAFF
        if (path.startsWith("/v1/admin/checkins")) {
            if (AirlineUser.ROLE_CHECKIN.equals(role)) {
                return;
            }
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Chỉ vai trò CHECKIN_STAFF hoặc AIRLINE_ADMIN mới được xử lý nghiệp vụ check-in");
        }

        // Nhật ký thao tác: AIRLINE_ADMIN hoặc FLIGHT_OPERATOR
        if (path.startsWith("/v1/admin/audit")) {
            if (AirlineUser.ROLE_OPERATOR.equals(role)) {
                return;
            }
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Chỉ vai trò FLIGHT_OPERATOR hoặc AIRLINE_ADMIN mới được xem nhật ký vận hành");
        }

        // Quản lý chuyến bay & tiến trình khai thác:
        // - GET: cả 3 vai trò đều được xem
        // - POST/PUT/PATCH/DELETE: chỉ AIRLINE_ADMIN hoặc FLIGHT_OPERATOR
        if (path.startsWith("/v1/admin/flights")) {
            if ("GET".equalsIgnoreCase(method)) {
                return;
            }
            if (AirlineUser.ROLE_OPERATOR.equals(role)) {
                return;
            }
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Chỉ vai trò FLIGHT_OPERATOR hoặc AIRLINE_ADMIN mới được tạo, sửa chuyến hoặc cập nhật tiến trình bay");
        }

        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Vai trò " + role + " không có quyền truy cập chức năng này");
    }

    private void checkInternalKey(String given) {
        if (internalKey == null || internalKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Cần đăng nhập (hoặc cấu hình AIRLINE_API_INTERNAL_KEY để dùng khóa nội bộ)");
        }
        boolean ok = given != null && MessageDigest.isEqual(
                given.getBytes(StandardCharsets.UTF_8), internalKey.getBytes(StandardCharsets.UTF_8));
        if (!ok) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Thiếu token đăng nhập hoặc sai X-Internal-Key");
        }
    }
}
