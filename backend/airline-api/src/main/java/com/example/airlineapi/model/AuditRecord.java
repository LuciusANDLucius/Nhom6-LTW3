package com.example.airlineapi.model;

import com.example.airlineapi.dto.AuditEntry;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

// Một dòng nhật ký thao tác admin (bảng audit_logs trong airline_db)
@Entity
@Table(name = "audit_logs")
public class AuditRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDateTime timestamp;

    @Column(nullable = false, length = 100)
    private String actor;

    @Column(nullable = false, length = 30)
    private String action;

    @Column(nullable = false, length = 60)
    private String target;

    @Column(length = 500)
    private String detail;

    public AuditRecord() {
    }

    public AuditRecord(String actor, String action, String target, String detail) {
        this.timestamp = LocalDateTime.now();
        this.actor = actor;
        this.action = action;
        this.target = target;
        this.detail = detail;
    }

    public AuditEntry toEntry() {
        return new AuditEntry(timestamp, actor, action, target, detail);
    }
}
