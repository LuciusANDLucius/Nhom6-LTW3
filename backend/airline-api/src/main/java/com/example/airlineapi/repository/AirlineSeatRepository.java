package com.example.airlineapi.repository;

import com.example.airlineapi.model.AirlineSeatRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AirlineSeatRepository extends JpaRepository<AirlineSeatRecord, Long> {
    List<AirlineSeatRecord> findByFlightId(String flightId);

    Optional<AirlineSeatRecord> findByFlightIdAndSeatNumber(String flightId, String seatNumber);
}
