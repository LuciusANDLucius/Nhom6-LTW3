package com.example.airlineapi.service;

import com.example.airlineapi.dto.AuditEntry;
import com.example.airlineapi.model.AuditRecord;
import com.example.airlineapi.repository.AuditRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Nhật ký thao tác admin của hãng, lưu trong bảng audit_logs (không mất khi khởi động lại).
 * recent() trả tối đa 200 dòng mới nhất, mới nhất đứng đầu.
 */
@Service
public class AuditLogService {
    private static final int MAX_ENTRIES = 200;

    private final AuditRepository repository;

    public AuditLogService(AuditRepository repository) {
        this.repository = repository;
    }

    public void record(String actor, String action, String target, String detail) {
        String who = (actor == null || actor.isBlank()) ? "airline-admin" : actor.trim();
        repository.save(new AuditRecord(who, action, target, cut(detail, 500)));
    }

    public List<AuditEntry> recent() {
        return repository.findAllByOrderByIdDesc(PageRequest.of(0, MAX_ENTRIES)).stream()
                .map(AuditRecord::toEntry)
                .toList();
    }

    private String cut(String text, int max) {
        return text == null || text.length() <= max ? text : text.substring(0, max);
    }
}
