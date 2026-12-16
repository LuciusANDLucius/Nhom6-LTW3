package com.example.airlineapi.repository;

import com.example.airlineapi.model.FlightRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface FlightRepository extends JpaRepository<FlightRecord, Long> {
    Optional<FlightRecord> findByFlightId(String flightId);

    boolean existsByFlightId(String flightId);

    // Chuyến kịch bản (VV9xx) chỉ nạp một bộ: bỏ qua nếu số hiệu này còn chuyến chưa bay
    boolean existsByFlightNumberAndDepartureTimeAfter(String flightNumber, LocalDateTime time);

    List<FlightRecord> findByFlightDateBetweenOrderByDepartureTime(LocalDate from, LocalDate to);

    List<FlightRecord> findByAircraftCodeAndFlightDateOrderByLegSequenceAscDepartureTimeAsc(
            String aircraftCode, LocalDate flightDate);

    List<FlightRecord> findByAircraftCodeAndFlightDateBetweenOrderByFlightDateAscLegSequenceAscDepartureTimeAsc(
            String aircraftCode, LocalDate from, LocalDate to);

    List<FlightRecord> findByFlightDateOrderByDepartureTimeAsc(LocalDate flightDate);
}
