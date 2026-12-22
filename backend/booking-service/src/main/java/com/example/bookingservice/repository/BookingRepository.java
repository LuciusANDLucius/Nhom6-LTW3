package com.example.bookingservice.repository;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import com.example.bookingservice.model.Booking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findAllByOrderByIdDesc();

    List<Booking> findByUserIdOrderByIdDesc(Long userId);

    List<Booking> findByFlightIdAndStatus(Long flightId, String status);

    // Chỉ cập nhật giờ bay, không ghi đè trạng thái đơn đang được thanh toán cùng lúc
    @Transactional
    @Modifying
    @Query("UPDATE Booking b SET b.departureTime = :departure, b.arrivalTime = :arrival "
            + "WHERE b.id = :id AND b.status = 'PENDING_PAYMENT'")
    void updatePendingTimes(@Param("id") Long id, @Param("departure") LocalDateTime departure,
                            @Param("arrival") LocalDateTime arrival);

    List<Booking> findByFlightIdAndStatusIn(Long flightId, List<String> statuses);

    List<Booking> findByStatusAndHoldExpiresAtBefore(String status, LocalDateTime threshold);

    List<Booking> findByStatusInAndDepartureTimeBetween(List<String> statuses, LocalDateTime from, LocalDateTime to);

    Optional<Booking> findByBookingCode(String bookingCode);
}
