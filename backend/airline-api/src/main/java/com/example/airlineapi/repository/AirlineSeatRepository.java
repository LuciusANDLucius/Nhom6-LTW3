package com.example.airlineapi.repository;

import com.example.airlineapi.model.AirlineSeatRecord;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AirlineSeatRepository extends JpaRepository<AirlineSeatRecord, Long> {
    List<AirlineSeatRecord> findByFlightId(String flightId);

    Optional<AirlineSeatRecord> findByFlightIdAndSeatNumber(String flightId, String seatNumber);

    // Khóa dòng (SELECT ... FOR UPDATE) các ghế cần chốt: hai đơn chốt cùng ghế cùng lúc thì đơn sau phải chờ
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from AirlineSeatRecord s where s.flightId = :flightId and s.seatNumber in :seatNumbers")
    List<AirlineSeatRecord> lockSeats(@Param("flightId") String flightId,
                                      @Param("seatNumbers") Collection<String> seatNumbers);

    // Khóa toàn bộ ghế của chuyến khi nhân viên hãng khóa / gán / đổi ghế (không ghi đè lên lần chốt của sàn)
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from AirlineSeatRecord s where s.flightId = :flightId")
    List<AirlineSeatRecord> lockAllByFlightId(@Param("flightId") String flightId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<AirlineSeatRecord> findByFlightIdAndBookingCode(String flightId, String bookingCode);
}
