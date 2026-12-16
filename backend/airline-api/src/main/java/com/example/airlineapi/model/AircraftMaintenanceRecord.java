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
 * Lịch bảo dưỡng định kỳ / sửa chữa đột xuất của tàu bay (bảng aircraft_maintenance).
 * Loại: A_CHECK (bảo dưỡng nhẹ) | C_CHECK (đại tu) | AOG_REPAIR (sửa chữa khẩn cấp).
 */
@Entity
@Table(name = "aircraft_maintenance")
public class AircraftMaintenanceRecord {
    public static final Set<String> VALID_TYPES = Set.of("A_CHECK", "C_CHECK", "AOG_REPAIR");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "aircraft_code", nullable = false, length = 20)
    private String aircraftCode;

    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;

    @Column(name = "maintenance_type", nullable = false, length = 20)
    private String maintenanceType;

    @Column(length = 255)
    private String note;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public AircraftMaintenanceRecord() {}

    public AircraftMaintenanceRecord(String aircraftCode, LocalDateTime startTime, LocalDateTime endTime,
                                     String maintenanceType, String note, String createdBy) {
        this.aircraftCode = aircraftCode;
        this.startTime = startTime;
        this.endTime = endTime;
        this.maintenanceType = maintenanceType;
        this.note = note;
        this.createdBy = createdBy;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }

    public String getAircraftCode() { return aircraftCode; }
    public void setAircraftCode(String aircraftCode) { this.aircraftCode = aircraftCode; }

    public LocalDateTime getStartTime() { return startTime; }
    public void setStartTime(LocalDateTime startTime) { this.startTime = startTime; }

    public LocalDateTime getEndTime() { return endTime; }
    public void setEndTime(LocalDateTime endTime) { this.endTime = endTime; }

    public String getMaintenanceType() { return maintenanceType; }
    public void setMaintenanceType(String maintenanceType) { this.maintenanceType = maintenanceType; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
