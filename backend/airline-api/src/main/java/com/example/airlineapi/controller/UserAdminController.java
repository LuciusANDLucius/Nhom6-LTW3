package com.example.airlineapi.controller;

import com.example.airlineapi.config.WebConfig;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.exception.NotFoundException;
import com.example.airlineapi.model.AirlineUser;
import com.example.airlineapi.repository.AirlineUserRepository;
import com.example.airlineapi.service.AuditLogService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Quản lý tài khoản nhân viên hãng bay (bảng airline_users): xem, tạo, đổi vai trò, gán sân bay công tác, khóa/mở khóa, đổi mật khẩu, xóa.
// Chỉ vai trò AIRLINE_ADMIN mới được truy cập (xem WebConfig).
@RestController
@RequestMapping("/v1/admin/users")
public class UserAdminController {
    private final AirlineUserRepository users;
    private final AuditLogService audit;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public UserAdminController(AirlineUserRepository users, AuditLogService audit) {
        this.users = users;
        this.audit = audit;
    }

    private static Map<String, Object> view(AirlineUser u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("email", u.getEmail());
        m.put("fullName", u.getFullName());
        m.put("role", u.getRole());
        m.put("status", u.getStatus());
        m.put("stationCode", u.getStationCode());
        m.put("permissions", AirlineUser.permissionsOf(u.getRole()));
        m.put("createdAt", String.valueOf(u.getCreatedAt()));
        return m;
    }

    private static String actorOf(HttpServletRequest request) {
        Object a = request.getAttribute(WebConfig.ACTOR_ATTRIBUTE);
        return a != null ? a.toString() : request.getHeader("X-Admin-Actor");
    }

    private static void checkPassword(String password) {
        if (password == null || password.length() < 6) {
            throw new BadRequestException("Mật khẩu phải có ít nhất 6 ký tự");
        }
    }

    private static String parseRole(String raw, String defaultRole) {
        if (raw == null || raw.isBlank()) {
            return defaultRole;
        }
        String normalized = raw.trim().toUpperCase();
        if (!AirlineUser.VALID_ROLES.contains(normalized)) {
            throw new BadRequestException("Vai trò không hợp lệ. Chỉ chấp nhận: " + AirlineUser.VALID_ROLES);
        }
        return normalized;
    }

    private static String parseStation(String raw, String defaultStation) {
        if (raw == null || raw.isBlank()) {
            return defaultStation;
        }
        String normalized = raw.trim().toUpperCase();
        if (!AirlineUser.VALID_STATIONS.contains(normalized)) {
            throw new BadRequestException("Sân bay công tác không hợp lệ. Chỉ chấp nhận: " + AirlineUser.VALID_STATIONS);
        }
        return normalized;
    }

    private long activeAdminCount() {
        long active = users.countByRoleAndStatus(AirlineUser.ROLE_ADMIN, AirlineUser.STATUS_ACTIVE);
        // Dữ liệu cũ trước migration có thể có status NULL -> fallback sang countByRole nếu active=0
        return active > 0 ? active : users.countByRole(AirlineUser.ROLE_ADMIN);
    }

    @GetMapping
    public List<Map<String, Object>> list() {
        return users.findAll().stream().map(UserAdminController::view).toList();
    }

    @PostMapping
    public Map<String, Object> create(@RequestBody Map<String, String> body, HttpServletRequest http) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String fullName = body.getOrDefault("fullName", "").trim();
        if (!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new BadRequestException("Email không hợp lệ");
        }
        if (fullName.isEmpty()) {
            throw new BadRequestException("Cần nhập họ tên");
        }
        checkPassword(body.get("password"));
        if (users.findByEmail(email).isPresent()) {
            throw new BadRequestException("Email này đã có tài khoản");
        }
        String role = parseRole(body.get("role"), AirlineUser.ROLE_OPERATOR);
        String station = parseStation(body.get("stationCode"), AirlineUser.STATION_ALL);
        AirlineUser saved = users.save(new AirlineUser(email, encoder.encode(body.get("password")), fullName, role, station));
        audit.record(actorOf(http), "CREATE_USER", email,
                "Tạo tài khoản " + fullName + " (" + role + ", trạm " + station + ")");
        return view(saved);
    }

    @PutMapping("/{id}/role")
    public Map<String, Object> changeRole(@PathVariable Long id, @RequestBody Map<String, String> body,
                                          HttpServletRequest http) {
        String newRole = parseRole(body == null ? null : body.get("role"), null);
        if (newRole == null) {
            throw new BadRequestException("Cần nhập vai trò mới (AIRLINE_ADMIN, FLIGHT_OPERATOR hoặc CHECKIN_STAFF)");
        }
        AirlineUser u = users.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
        if (AirlineUser.ROLE_ADMIN.equals(u.getRole()) && !AirlineUser.ROLE_ADMIN.equals(newRole)) {
            if (u.getEmail().equalsIgnoreCase(actorOf(http))) {
                throw new BadRequestException("Không thể tự hạ quyền tài khoản đang đăng nhập");
            }
            if (!u.isLocked() && activeAdminCount() <= 1) {
                throw new BadRequestException("Phải còn ít nhất một tài khoản AIRLINE_ADMIN đang hoạt động");
            }
        }
        String oldRole = u.getRole();
        users.save(u.withRole(newRole));
        audit.record(actorOf(http), "CHANGE_ROLE", u.getEmail(), oldRole + " -> " + newRole);
        return view(u);
    }

    @PatchMapping("/{id}/status")
    public Map<String, Object> changeStatus(@PathVariable Long id, @RequestBody Map<String, String> body,
                                            HttpServletRequest http) {
        String raw = body == null ? null : body.get("status");
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Cần truyền trạng thái ACTIVE hoặc LOCKED");
        }
        String nextStatus = raw.trim().toUpperCase();
        if (!AirlineUser.VALID_STATUSES.contains(nextStatus)) {
            throw new BadRequestException("Trạng thái tài khoản chỉ chấp nhận ACTIVE hoặc LOCKED");
        }
        AirlineUser u = users.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
        if (AirlineUser.STATUS_LOCKED.equals(nextStatus)) {
            if (u.getEmail().equalsIgnoreCase(actorOf(http))) {
                throw new BadRequestException("Không thể tự khóa tài khoản đang đăng nhập");
            }
            if (AirlineUser.ROLE_ADMIN.equals(u.getRole()) && !u.isLocked() && activeAdminCount() <= 1) {
                throw new BadRequestException("Phải còn ít nhất một tài khoản AIRLINE_ADMIN đang hoạt động");
            }
        }
        users.save(u.withStatus(nextStatus));
        String action = AirlineUser.STATUS_LOCKED.equals(nextStatus) ? "LOCK_USER" : "UNLOCK_USER";
        audit.record(actorOf(http), action, u.getEmail(),
                AirlineUser.STATUS_LOCKED.equals(nextStatus)
                        ? "Khóa mềm tài khoản nhân viên (" + u.getRole() + ")"
                        : "Mở khóa tài khoản nhân viên (" + u.getRole() + ")");
        return view(u);
    }

    @PutMapping("/{id}/station")
    public Map<String, Object> changeStation(@PathVariable Long id, @RequestBody Map<String, String> body,
                                             HttpServletRequest http) {
        String nextStation = parseStation(body == null ? null : body.get("stationCode"), null);
        if (nextStation == null) {
            throw new BadRequestException("Cần chọn mã sân bay công tác (ALL, SGN, HAN, DAD, PQC, CXR, DLI, HPH hoặc VCA)");
        }
        AirlineUser u = users.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
        String oldStation = u.getStationCode();
        users.save(u.withStationCode(nextStation));
        audit.record(actorOf(http), "CHANGE_STATION", u.getEmail(),
                "Đổi phạm vi sân bay: " + oldStation + " -> " + nextStation);
        return view(u);
    }

    @PutMapping("/{id}/password")
    public Map<String, Object> changePassword(@PathVariable Long id, @RequestBody Map<String, String> body,
                                              HttpServletRequest http) {
        checkPassword(body.get("password"));
        AirlineUser u = users.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
        users.save(u.withPassword(encoder.encode(body.get("password"))));
        audit.record(actorOf(http), "CHANGE_PASSWORD", u.getEmail(), "Đặt lại mật khẩu");
        return view(u);
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Long id, HttpServletRequest http) {
        AirlineUser u = users.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
        if (u.getEmail().equalsIgnoreCase(actorOf(http))) {
            throw new BadRequestException("Không thể tự xóa tài khoản đang đăng nhập");
        }
        if (AirlineUser.ROLE_ADMIN.equals(u.getRole()) && !u.isLocked() && activeAdminCount() <= 1) {
            throw new BadRequestException("Phải còn ít nhất một tài khoản AIRLINE_ADMIN đang hoạt động");
        }
        users.delete(u);
        audit.record(actorOf(http), "DELETE_USER", u.getEmail(), "Xóa tài khoản (" + u.getRole() + ")");
        return view(u);
    }
}
