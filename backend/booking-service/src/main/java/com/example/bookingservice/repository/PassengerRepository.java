package com.example.bookingservice.repository;

import com.example.bookingservice.model.Passenger;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface PassengerRepository extends JpaRepository<Passenger, Long> {
    List<Passenger> findByBookingId(Long bookingId);

    // Đếm số hành khách đã đặt (đang giữ chỗ hoặc đã xác nhận) nhưng chưa chọn ghế cụ thể (seatId IS NULL)
    // để trừ vào sức chứa khoang, chống bán quá chỗ (overbooking)
    @Query("SELECT COUNT(p) FROM Passenger p JOIN Booking b ON p.bookingId = b.id " +
            "WHERE b.flightId = :flightId AND p.seatId IS NULL " +
            "AND b.fareClass IN :fareClasses AND b.status IN :statuses " +
            "AND (p.passengerType IS NULL OR p.passengerType <> 'INFANT')")
    long countUnassignedByFlightAndCabin(@Param("flightId") Long flightId,
                                         @Param("fareClasses") Collection<String> fareClasses,
                                         @Param("statuses") Collection<String> statuses);

    @Query("SELECT COUNT(p) FROM Passenger p JOIN Booking b ON p.bookingId = b.id " +
            "WHERE b.flightId = :flightId AND p.passengerType = :passengerType " +
            "AND b.status IN :statuses")
    long countByFlightAndPassengerType(@Param("flightId") Long flightId,
                                       @Param("passengerType") String passengerType,
                                       @Param("statuses") Collection<String> statuses);

    @Query("SELECT COALESCE(SUM(COALESCE(p.petCount, 0)), 0) FROM Passenger p JOIN Booking b ON p.bookingId = b.id " +
            "WHERE b.flightId = :flightId AND b.status IN :statuses")
    long sumPetsByFlight(@Param("flightId") Long flightId,
                         @Param("statuses") Collection<String> statuses);

    @Query("SELECT COUNT(p) FROM Passenger p JOIN Booking b ON p.bookingId = b.id " +
            "WHERE b.flightId = :flightId AND p.specialServiceCode IN :codes AND b.status IN :statuses")
    long countByFlightAndSpecialServiceIn(@Param("flightId") Long flightId,
                                          @Param("codes") Collection<String> codes,
                                          @Param("statuses") Collection<String> statuses);
}
