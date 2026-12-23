package com.example.airlineapi.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

// Tài khoản nhân viên hãng bay (bảng airline_users trong airline_db). Tách hẳn khỏi người dùng của sàn (user_db).
@Entity
@Table(name = "airline_users")
public class AirlineUser {
    public static final String ROLE_ADMIN = "AIRLINE_ADMIN";           // Toàn quyền quản trị hãng & tài khoản
    public static final String ROLE_OPERATOR = "FLIGHT_OPERATOR";      // Điều hành bay: lịch bay, hoãn/hủy, tiến trình khai thác
    public static final String ROLE_CHECKIN = "CHECKIN_STAFF";         // Nhân viên quầy check-in của hãng
    public static final Set<String> VALID_ROLES = Set.of(ROLE_ADMIN, ROLE_OPERATOR, ROLE_CHECKIN);

    public static final String STATUS_ACTIVE = "ACTIVE";
    public static final String STATUS_LOCKED = "LOCKED";
    public static final Set<String> VALID_STATUSES = Set.of(STATUS_ACTIVE, STATUS_LOCKED);

    public static final String STATION_ALL = "ALL";
    public static final Set<String> VALID_STATIONS = Set.of("ALL", "SGN", "HAN", "DAD", "PQC", "CXR", "DLI", "HPH", "VCA");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(nullable = false, length = 100)
    private String password;   // mã hóa BCrypt

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(nullable = false, length = 20)
    private String role;

    @Column(length = 20)
    private String status = STATUS_ACTIVE;       // ACTIVE | LOCKED

    @Column(name = "station_code", length = 10)
    private String stationCode = STATION_ALL;    // ALL | SGN | HAN | DAD | PQC (phạm vi sân bay cho CHECKIN_STAFF)

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public AirlineUser() {
    }

    public AirlineUser(String email, String passwordHash, String fullName, String role) {
        this(email, passwordHash, fullName, role, STATION_ALL);
    }

    public AirlineUser(String email, String passwordHash, String fullName, String role, String stationCode) {
        this.email = email;
        this.password = passwordHash;
        this.fullName = fullName;
        this.role = role;
        this.status = STATUS_ACTIVE;
        this.stationCode = (stationCode == null || stationCode.isBlank()) ? STATION_ALL : stationCode.trim().toUpperCase();
        this.createdAt = LocalDateTime.now();
    }

    public AirlineUser withPassword(String passwordHash) {
        this.password = passwordHash;
        return this;
    }

    public AirlineUser withRole(String newRole) {
        this.role = newRole;
        return this;
    }

    public AirlineUser withStatus(String newStatus) {
        this.status = newStatus;
        return this;
    }

    public AirlineUser withStationCode(String newStation) {
        this.stationCode = newStation;
        return this;
    }

    public boolean isLocked() {
        return STATUS_LOCKED.equalsIgnoreCase(status);
    }

    public static List<String> permissionsOf(String role) {
        if (ROLE_ADMIN.equals(role)) {
            return List.of("FLIGHT_READ", "FLIGHT_WRITE", "OPERATION_WRITE", "FLEET_MANAGE",
                    "CHECKIN_MANAGE", "AUDIT_READ", "USER_MANAGE", "CHAOS_MANAGE");
        }
        if (ROLE_OPERATOR.equals(role)) {
            return List.of("FLIGHT_READ", "FLIGHT_WRITE", "OPERATION_WRITE", "AUDIT_READ");
        }
        if (ROLE_CHECKIN.equals(role)) {
            return List.of("FLIGHT_READ", "CHECKIN_MANAGE");
        }
        return List.of();
    }

    public Long getId() { return id; }

    public String getEmail() { return email; }

    public String getPassword() { return password; }

    public String getFullName() { return fullName; }

    public String getRole() { return role; }

    public String getStatus() {
        return (status == null || status.isBlank()) ? STATUS_ACTIVE : status;
    }

    public String getStationCode() {
        return (stationCode == null || stationCode.isBlank()) ? STATION_ALL : stationCode;
    }

    public LocalDateTime getCreatedAt() { return createdAt; }
}
