package com.example.airlineapi.repository;

import com.example.airlineapi.model.AircraftRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AircraftRepository extends JpaRepository<AircraftRecord, Long> {
    Optional<AircraftRecord> findByCode(String code);

    boolean existsByCode(String code);

    List<AircraftRecord> findAllByOrderByCodeAsc();
}
