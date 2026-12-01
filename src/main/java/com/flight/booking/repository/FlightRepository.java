package com.flight.booking.repository;

import com.flight.booking.entity.Flight;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface FlightRepository extends JpaRepository<Flight, Long> {
    Optional<Flight> findByFlightNumber(String flightNumber);
    List<Flight> findByStatus(String status);
    long countByStatus(String status);
    List<Flight> findTop5ByOrderByDepartureTimeAsc();

    @Query("SELECT f FROM Flight f WHERE f.departureAirport.code = :fromCode AND f.arrivalAirport.code = :toCode " +
           "AND f.departureTime >= :startTime AND f.departureTime <= :endTime AND f.status <> 'CANCELLED'")
    List<Flight> searchFlights(String fromCode, String toCode, LocalDateTime startTime, LocalDateTime endTime);
}

