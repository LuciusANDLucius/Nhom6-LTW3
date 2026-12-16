package com.example.bookingservice.repository;

import com.example.bookingservice.model.Booking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findAllByOrderByIdDesc();

    List<Booking> findByUserIdOrderByIdDesc(Long userId);

    List<Booking> findByFlightIdAndStatus(Long flightId, String status);

    List<Booking> findByStatusAndHoldExpiresAtBefore(String status, LocalDateTime threshold);

    Optional<Booking> findByBookingCode(String bookingCode);
}
