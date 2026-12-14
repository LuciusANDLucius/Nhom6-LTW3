package com.example.airlineapi.dto;

import java.time.LocalDateTime;

// Một dòng nhật ký thao tác admin của hãng bay
public record AuditEntry(
        LocalDateTime timestamp,
        String actor,
        String action,
        String target,
        String detail) {
}
