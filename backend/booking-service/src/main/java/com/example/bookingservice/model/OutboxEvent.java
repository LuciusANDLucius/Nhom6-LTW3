package com.example.bookingservice.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

// Sự kiện chờ gửi sang RabbitMQ, lưu cùng giao dịch với đơn để không bị mất khi RabbitMQ lỗi
@Entity
@Table(name = "outbox_event", indexes = @Index(columnList = "sent_at, id"))
public class OutboxEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "routing_key", nullable = false, length = 100)
    private String routingKey;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String payload;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;

    protected OutboxEvent() {}

    public OutboxEvent(String routingKey, String payload) {
        this.routingKey = routingKey;
        this.payload = payload;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getRoutingKey() { return routingKey; }
    public String getPayload() { return payload; }
    public LocalDateTime getSentAt() { return sentAt; }
    public void markSent() { this.sentAt = LocalDateTime.now(); }
}
