package com.flight.booking.repository;

import com.flight.booking.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findByStatus(String status);
    List<Booking> findByPaymentStatus(String paymentStatus);
    long countByPaymentStatus(String paymentStatus);
    List<Booking> findTop10ByOrderByBookingDateDesc();

    @Query("SELECT SUM(b.totalAmount) FROM Booking b WHERE b.status = 'PAID'")
    Double sumTotalRevenue();
}
