package com.example.airlineapi.dto;

import java.time.LocalDateTime;

// Body của POST /v1/admin/flights/{flightNumber}/status
public class StatusRequest {
    private String status;
    private String reason;
    private String delayCode;             // WEATHER | TECHNICAL | ATC | ROTATIONAL | OPERATIONAL
    private LocalDateTime newDepartureTime;   // chỉ dùng khi hoãn chuyến (DELAYED)
    private Boolean cascadeDelay;         // true = tự động lùi các chặng sau cùng tàu bay bị ảnh hưởng quay đầu

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getDelayCode() { return delayCode; }
    public void setDelayCode(String delayCode) { this.delayCode = delayCode; }

    public LocalDateTime getNewDepartureTime() { return newDepartureTime; }
    public void setNewDepartureTime(LocalDateTime newDepartureTime) { this.newDepartureTime = newDepartureTime; }

    public Boolean getCascadeDelay() { return cascadeDelay; }
    public void setCascadeDelay(Boolean cascadeDelay) { this.cascadeDelay = cascadeDelay; }
}
