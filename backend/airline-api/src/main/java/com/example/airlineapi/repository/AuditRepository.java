package com.example.airlineapi.repository;

import com.example.airlineapi.model.AuditRecord;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditRepository extends JpaRepository<AuditRecord, Long> {
    List<AuditRecord> findAllByOrderByIdDesc(Pageable pageable);
}
