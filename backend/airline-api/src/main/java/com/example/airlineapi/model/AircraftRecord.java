package com.example.airlineapi.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.Set;

/**
 * Hồ sơ tàu bay thuộc đội bay của hãng (bảng aircraft trong airline_db).
 * Trạng thái: ACTIVE (đang khai thác) | MAINTENANCE (đang bảo dưỡng) | AOG (dừng khai thác khẩn cấp).
 */
@Entity
@Table(name = "aircraft")
public class AircraftRecord {
    public static final String STATUS_ACTIVE = "ACTIVE";
    public static final String STATUS_MAINTENANCE = "MAINTENANCE";
    public static final String STATUS_AOG = "AOG";
    public static final Set<String> VALID_STATUSES = Set.of(STATUS_ACTIVE, STATUS_MAINTENANCE, STATUS_AOG);

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(name = "aircraft_type", nullable = false, length = 40)
    private String aircraftType;

    @Column(name = "home_base", nullable = false, length = 3)
    private String homeBase;

    @Column(name = "business_seats", nullable = false)
    private int businessSeats = 12;

    @Column(name = "economy_seats", nullable = false)
    private int economySeats = 48;

    @Column(nullable = false, length = 20)
    private String status = STATUS_ACTIVE;

    @Column(length = 255)
    private String note;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public AircraftRecord() {}

    public AircraftRecord(String code, String aircraftType, String homeBase,
                          int businessSeats, int economySeats, String status, String note) {
        this.code = code;
        this.aircraftType = aircraftType;
        this.homeBase = homeBase;
        this.businessSeats = businessSeats;
        this.economySeats = economySeats;
        this.status = status;
        this.note = note;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
    }

    public Long getId() { return id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getAircraftType() { return aircraftType; }
    public void setAircraftType(String aircraftType) { this.aircraftType = aircraftType; }

    public String getHomeBase() { return homeBase; }
    public void setHomeBase(String homeBase) { this.homeBase = homeBase; }

    public int getBusinessSeats() { return businessSeats; }
    public void setBusinessSeats(int businessSeats) { this.businessSeats = businessSeats; }

    public int getEconomySeats() { return economySeats; }
    public void setEconomySeats(int economySeats) { this.economySeats = economySeats; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
