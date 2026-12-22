package com.example.apigateway.filter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.data.redis.core.ReactiveStringRedisTemplate;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;

/**
 * Kiểm tra JWT cho mọi request đi qua Gateway.
 * - Đường dẫn công khai: đăng nhập, đăng ký, xem chuyến bay / sân bay (GET).
 * - Sửa dữ liệu chuyến bay / sân bay và xem danh sách user: chỉ ADMIN.
 * - Còn lại: cần token hợp lệ.
 * Sau khi kiểm tra xong, Gateway gắn X-User-Id và X-User-Role để service phía sau dùng.
 */
@Component
public class JwtAuthFilter implements GlobalFilter, Ordered {
    // Khóa Redis do user-service ghi khi admin khóa tài khoản (xem LockedUserRegistry ở user-service)
    private static final String LOCKED_KEY_PREFIX = "user-locked:";
    // Thời điểm (giây) đổi mật khẩu gần nhất: token phát hành trước đó không dùng được nữa
    private static final String VALID_AFTER_PREFIX = "token-valid-after:";
    private static final String LOCKED_MESSAGE = "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên!";
    private static final String REVOKED_MESSAGE = "Mật khẩu đã được thay đổi. Vui lòng đăng nhập lại!";

    private final SecretKey key;
    private final ReactiveStringRedisTemplate redis;

    public JwtAuthFilter(@Value("${jwt.secret}") String secret, ReactiveStringRedisTemplate redis) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.redis = redis;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String path = request.getURI().getPath();
        HttpMethod method = request.getMethod();

        // Luôn xóa header giả mạo do client gửi lên
        ServerHttpRequest clean = request.mutate()
                .headers(h -> {
                    h.remove("X-User-Id");
                    h.remove("X-User-Role");
                })
                .build();

        if (HttpMethod.OPTIONS.equals(method) || isPublic(method, path)) {
            if (HttpMethod.POST.equals(method) && path.equals("/api/vouchers/validate")) {
                String optHeader = request.getHeaders().getFirst("Authorization");
                if (optHeader != null && optHeader.startsWith("Bearer ")) {
                    try {
                        Claims optClaims = Jwts.parser().verifyWith(key).build()
                                .parseSignedClaims(optHeader.substring(7)).getPayload();
                        ServerHttpRequest optAuthed = clean.mutate()
                                .header("X-User-Id", optClaims.getSubject())
                                .header("X-User-Role", optClaims.get("role", String.class))
                                .build();
                        // Tài khoản bị khóa: coi như khách chưa đăng nhập (không gắn X-User-Id)
                        return blockReason(optClaims)
                                .flatMap(reason -> chain.filter(exchange.mutate()
                                        .request(reason.isEmpty() ? optAuthed : clean).build()));
                    } catch (JwtException | IllegalArgumentException ignored) {
                    }
                }
            }
            return chain.filter(exchange.mutate().request(clean).build());
        }

        String header = request.getHeaders().getFirst("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            return reject(exchange, HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập để tiếp tục!");
        }

        Claims claims;
        try {
            claims = Jwts.parser().verifyWith(key).build()
                    .parseSignedClaims(header.substring(7)).getPayload();
        } catch (JwtException | IllegalArgumentException e) {
            return reject(exchange, HttpStatus.UNAUTHORIZED, "Token không hợp lệ hoặc đã hết hạn!");
        }

        String role = claims.get("role", String.class);
        if (needAdmin(method, path) && !"ADMIN".equals(role)) {
            return reject(exchange, HttpStatus.FORBIDDEN, "Bạn không có quyền thực hiện thao tác này!");
        }
        if (isFlightScheduleWrite(method, path)) {
            return reject(exchange, HttpStatus.FORBIDDEN,
                    "Lịch bay do hãng bay quản lý. Hãy tạo, sửa hoặc đổi trạng thái chuyến ở trang quản trị của hãng (/airline).");
        }
        if (isSeatStatusWrite(method, path)) {
            return reject(exchange, HttpStatus.FORBIDDEN,
                    "Trạng thái ghế do hãng bay quản lý. Sàn chỉ được xem sơ đồ ghế; hãy thay đổi trạng thái ghế ở cổng hãng bay (/airline).");
        }

        ServerHttpRequest authed = clean.mutate()
                .header("X-User-Id", claims.getSubject())
                .header("X-User-Role", role)
                .build();
        // Tài khoản đã bị khóa thì chặn luôn, kể cả khi token vẫn còn hạn.
        // Redis lỗi thì cho qua (giống cách giữ ghế: mất Redis vẫn chạy được), đăng nhập mới vẫn bị user-service chặn.
        return blockReason(claims)
                .flatMap(reason -> reason.isEmpty()
                        ? chain.filter(exchange.mutate().request(authed).build())
                        : reject(exchange, HttpStatus.UNAUTHORIZED, reason));
    }

    // Chuỗi rỗng nghĩa là token dùng được
    private Mono<String> blockReason(Claims claims) {
        String userId = claims.getSubject();
        if (userId == null) {
            return Mono.just("");
        }
        return redis.opsForValue().multiGet(List.of(LOCKED_KEY_PREFIX + userId, VALID_AFTER_PREFIX + userId))
                .map(values -> {
                    if (values.get(0) != null) return LOCKED_MESSAGE;
                    String validAfter = values.get(1);
                    boolean revoked = validAfter != null && (claims.getIssuedAt() == null
                            || claims.getIssuedAt().getTime() / 1000 < Long.parseLong(validAfter));
                    return revoked ? REVOKED_MESSAGE : "";
                })
                .timeout(Duration.ofMillis(500))
                .onErrorReturn("")
                .defaultIfEmpty("");
    }

    private boolean isPublic(HttpMethod method, String path) {
        if (HttpMethod.POST.equals(method)
                && (path.equals("/api/users/login") || path.equals("/api/users/register")
                    || path.equals("/api/users/forgot-password") || path.equals("/api/users/reset-password"))) {
            return true;
        }
        if (HttpMethod.GET.equals(method) && (path.equals("/api/price-compare/status") || path.equals("/api/pricing/policy"))) {
            return true;   // trạng thái so sánh giá & biểu phí/thuế hiện hành của sàn
        }
        if (HttpMethod.POST.equals(method) && path.equals("/api/bookings/quote")) {
            return true;   // báo giá chi tiết vé + phí + thuế trước khi đặt
        }
        if (HttpMethod.GET.equals(method) && path.equals("/api/vouchers/active")) {
            return true;   // danh sách voucher đang hoạt động của sàn
        }
        if (HttpMethod.POST.equals(method) && path.equals("/api/vouchers/validate")) {
            return true;   // kiểm tra mã voucher trước khi đặt (gắn X-User-Id nếu có token)
        }
        // Kiểm tra trạng thái giữ ghế 10p cần JWT để xác định chính chủ (X-User-Id)
        if (path.matches("/api/flights/seats/\\d+/hold")) {
            return false;
        }
        return HttpMethod.GET.equals(method)
                && (path.startsWith("/api/flights") || path.startsWith("/api/airports"));
    }

    // Tạo, sửa, đổi trạng thái, xóa chuyến bay trực tiếp ở flight-service bị chặn: nguồn sự thật là airline-api.
    // Vẫn cho: đồng bộ (/sync), giữ/nhả ghế 10 phút (/seats/{id}/hold).
    private boolean isFlightScheduleWrite(HttpMethod method, String path) {
        if (HttpMethod.POST.equals(method)) {
            return path.equals("/api/flights") || path.equals("/api/flights/");
        }
        if (HttpMethod.PUT.equals(method) || HttpMethod.PATCH.equals(method) || HttpMethod.DELETE.equals(method)) {
            return path.matches("/api/flights/\\d+(/status)?");
        }
        return false;
    }

    // Thay đổi trạng thái ghế trực tiếp qua Gateway bị chặn: chỉ hãng bay (/airline) mới được đổi trạng thái ghế.
    // Luồng đặt vé nội bộ (booking-service -> flight-service qua Eureka) và giữ/nhả ghế 10p của khách vẫn hoạt động bình thường.
    private boolean isSeatStatusWrite(HttpMethod method, String path) {
        return HttpMethod.PATCH.equals(method) && path.matches("/api/flights/seats/\\d+/status");
    }

    private boolean needAdmin(HttpMethod method, String path) {
        // Xem / giữ / nhả ghế 10 phút: người dùng đã đăng nhập là đủ, không cần ADMIN
        if (path.matches("/api/flights/seats/\\d+/hold")) {
            return false;
        }
        if (path.startsWith("/api/flights") || path.startsWith("/api/airports") || path.startsWith("/api/pricing")) {
            return true; // đến đây thì không phải GET công khai (VD: sửa giá bán sàn, cấu hình phí/thuế, sync)
        }
        if (HttpMethod.POST.equals(method) && (path.equals("/api/notifications") || path.equals("/api/notifications/"))) {
            return true;
        }
        if (path.equals("/api/users") || path.matches("/api/users/\\d+(/status)?")) {
            if (HttpMethod.POST.equals(method) || HttpMethod.PUT.equals(method)
                    || HttpMethod.PATCH.equals(method) || HttpMethod.DELETE.equals(method)) {
                return true;
            }
        }
        if (path.startsWith("/api/vouchers")) {
            return true; // đến đây thì không phải /active hoặc /validate -> thao tác quản trị voucher chỉ ADMIN
        }
        if (HttpMethod.POST.equals(method) && path.matches("/api/bookings/\\d+/approve-refund")) {
            return true;
        }
        return HttpMethod.GET.equals(method)
                && (path.equals("/api/users") || path.equals("/api/bookings"));
    }

    private Mono<Void> reject(ServerWebExchange exchange, HttpStatus status, String message) {
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(status);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        String body = "{\"status\":" + status.value() + ",\"message\":\"" + message + "\"}";
        DataBuffer buffer = response.bufferFactory().wrap(body.getBytes(StandardCharsets.UTF_8));
        return response.writeWith(Mono.just(buffer));
    }

    @Override
    public int getOrder() {
        return -1;
    }
}
