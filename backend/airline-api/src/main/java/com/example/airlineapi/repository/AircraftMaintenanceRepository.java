package com.example.airlineapi.repository;

import com.example.airlineapi.model.AircraftMaintenanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface AircraftMaintenanceRepository extends JpaRepository<AircraftMaintenanceRecord, Long> {
    List<AircraftMaintenanceRecord> findByAircraftCodeOrderByStartTimeDesc(String aircraftCode);

    List<AircraftMaintenanceRecord> findByAircraftCodeAndEndTimeAfterAndStartTimeBefore(
            String aircraftCode, LocalDateTime start, LocalDateTime end);

    List<AircraftMaintenanceRecord> findByEndTimeAfterOrderByStartTimeAsc(LocalDateTime time);
}
