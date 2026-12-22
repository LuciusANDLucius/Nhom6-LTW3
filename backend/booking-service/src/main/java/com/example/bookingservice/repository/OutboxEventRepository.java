package com.example.bookingservice.repository;

import com.example.bookingservice.model.OutboxEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, Long> {
    List<OutboxEvent> findTop50BySentAtIsNullOrderByIdAsc();
}
