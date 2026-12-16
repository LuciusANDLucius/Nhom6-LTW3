package com.example.airlineapi.dto;

import java.time.LocalDateTime;

public class MaintenanceRequest {
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String maintenanceType; // A_CHECK | C_CHECK | AOG_REPAIR
    private String note;

    public LocalDateTime getStartTime() { return startTime; }
    public void setStartTime(LocalDateTime startTime) { this.startTime = startTime; }

    public LocalDateTime getEndTime() { return endTime; }
    public void setEndTime(LocalDateTime endTime) { this.endTime = endTime; }

    public String getMaintenanceType() { return maintenanceType; }
    public void setMaintenanceType(String maintenanceType) { this.maintenanceType = maintenanceType; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
