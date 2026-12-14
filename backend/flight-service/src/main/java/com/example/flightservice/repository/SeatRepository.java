package com.example.flightservice.repository;

import com.example.flightservice.model.Seat;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SeatRepository extends JpaRepository<Seat, Long> {
    List<Seat> findByFlightId(Long flightId);
    List<Seat> findByFlightIdOrderBySeatNumberAsc(Long flightId);
    long countByFlightIdAndStatus(Long flightId, String status);

    long countByFlightIdAndStatusAndSeatClass(Long flightId, String status, String seatClass);

    void deleteByFlightId(Long flightId);
}
