package com.example.bookingservice.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDateTime;

@JsonIgnoreProperties(ignoreUnknown = true)
public class SeatInfo {
    private Long id;
    private Long flightId;
    private String seatNumber;
    private String seatClass;   // BUSINESS | ECONOMY
    private String status;
    private boolean held;
    private Long heldByUserId;
    private boolean heldByCurrentUser;
    private long holdRemainingSeconds;
    private LocalDateTime holdExpiresAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getFlightId() { return flightId; }
    public void setFlightId(Long flightId) { this.flightId = flightId; }

    public String getSeatNumber() { return seatNumber; }
    public void setSeatNumber(String seatNumber) { this.seatNumber = seatNumber; }

    public String getSeatClass() { return seatClass; }
    public void setSeatClass(String seatClass) { this.seatClass = seatClass; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public boolean isHeld() { return held; }
    public void setHeld(boolean held) { this.held = held; }

    public Long getHeldByUserId() { return heldByUserId; }
    public void setHeldByUserId(Long heldByUserId) { this.heldByUserId = heldByUserId; }

    public boolean isHeldByCurrentUser() { return heldByCurrentUser; }
    public void setHeldByCurrentUser(boolean heldByCurrentUser) { this.heldByCurrentUser = heldByCurrentUser; }

    public long getHoldRemainingSeconds() { return holdRemainingSeconds; }
    public void setHoldRemainingSeconds(long holdRemainingSeconds) { this.holdRemainingSeconds = holdRemainingSeconds; }

    public LocalDateTime getHoldExpiresAt() { return holdExpiresAt; }
    public void setHoldExpiresAt(LocalDateTime holdExpiresAt) { this.holdExpiresAt = holdExpiresAt; }
}
