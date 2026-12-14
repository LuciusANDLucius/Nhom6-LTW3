package com.example.airlineapi.dto;

import java.time.LocalDateTime;

// Body của POST /v1/admin/flights/{flightNumber}/status
public class StatusRequest {
    private String status;
    private String reason;
    private LocalDateTime newDepartureTime;   // chỉ dùng khi hoãn chuyến (DELAYED)

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public LocalDateTime getNewDepartureTime() { return newDepartureTime; }
    public void setNewDepartureTime(LocalDateTime newDepartureTime) { this.newDepartureTime = newDepartureTime; }
}
