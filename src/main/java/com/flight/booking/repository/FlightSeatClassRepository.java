package com.flight.booking.repository;

import com.flight.booking.entity.FlightSeatClass;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface FlightSeatClassRepository extends JpaRepository<FlightSeatClass, Long> {
    List<FlightSeatClass> findByFlightId(Long flightId);
    Optional<FlightSeatClass> findByFlightIdAndSeatClass(Long flightId, String seatClass);
    void deleteByFlightId(Long flightId);
}

