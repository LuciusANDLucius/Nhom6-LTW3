package com.example.flightservice.repository;

import com.example.flightservice.model.Flight;
import org.springframework.data.jpa.repository.JpaRepository;


import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface FlightRepository extends JpaRepository<Flight, Long> {
    Optional<Flight> findByFlightNumberAndDepartureTime(String flightNumber, LocalDateTime departureTime);
    // Tìm chuyến theo số hiệu trong một khoảng thời gian (dùng để không tạo trùng chuyến kịch bản)
    List<Flight> findByFlightNumberAndDepartureTimeBetween(String flightNumber, LocalDateTime from, LocalDateTime to);

    Optional<Flight> findByExternalId(String externalId);

    long countByDepartureTimeAfter(LocalDateTime time);

    long countByDepartureTimeBetween(LocalDateTime from, LocalDateTime to);

    boolean existsByDepartureAirportIdOrArrivalAirportId(Long departureAirportId, Long arrivalAirportId);

    List<Flight> findByDepartureAirportIdAndArrivalAirportIdAndDepartureTimeBetweenOrderByDepartureTime(
            Long departureAirportId, Long arrivalAirportId, LocalDateTime from, LocalDateTime to);
}
