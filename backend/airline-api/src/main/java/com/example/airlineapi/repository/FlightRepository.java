package com.example.airlineapi.repository;

import com.example.airlineapi.model.FlightRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface FlightRepository extends JpaRepository<FlightRecord, Long> {
    Optional<FlightRecord> findByFlightId(String flightId);

    boolean existsByFlightId(String flightId);

    @Modifying(flushAutomatically = true)
    @Query("update FlightRecord f set f.checkinSequence = greatest(coalesce(f.checkinSequence, 0), :floor) + 1 "
            + "where f.flightId = :flightId")
    int advanceCheckinSequence(@Param("flightId") String flightId, @Param("floor") int floor);

    @Query("select f.checkinSequence from FlightRecord f where f.flightId = :flightId")
    Integer currentCheckinSequence(@Param("flightId") String flightId);

    // Chuyến kịch bản (VV9xx) chỉ nạp một bộ: bỏ qua nếu số hiệu này còn chuyến chưa bay
    boolean existsByFlightNumberAndDepartureTimeAfter(String flightNumber, LocalDateTime time);

    List<FlightRecord> findByFlightDateBetweenOrderByDepartureTime(LocalDate from, LocalDate to);

    List<FlightRecord> findByAircraftCodeAndFlightDateOrderByLegSequenceAscDepartureTimeAsc(
            String aircraftCode, LocalDate flightDate);

    List<FlightRecord> findByAircraftCodeAndFlightDateBetweenOrderByFlightDateAscLegSequenceAscDepartureTimeAsc(
            String aircraftCode, LocalDate from, LocalDate to);

    List<FlightRecord> findByFlightDateOrderByDepartureTimeAsc(LocalDate flightDate);
}
