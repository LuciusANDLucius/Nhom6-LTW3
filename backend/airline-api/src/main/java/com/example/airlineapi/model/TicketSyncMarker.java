package com.example.airlineapi.model;

import jakarta.persistence.*;

// Số thứ tự của tin đồng bộ mới nhất đã áp dụng cho mỗi mã đặt chỗ, để tin cũ gửi lại không ghi đè
@Entity
@Table(name = "ticket_sync_marker")
public class TicketSyncMarker {
    @Id
    @Column(name = "booking_code", length = 20)
    private String bookingCode;

    @Column(name = "last_sequence", nullable = false)
    private long lastSequence;

    protected TicketSyncMarker() {}

    public TicketSyncMarker(String bookingCode) { this.bookingCode = bookingCode; }

    public long getLastSequence() { return lastSequence; }
    public void setLastSequence(long lastSequence) { this.lastSequence = lastSequence; }
}
