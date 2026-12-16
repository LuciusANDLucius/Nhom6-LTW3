package com.example.airlineapi.repository;

import com.example.airlineapi.model.CheckInRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CheckInRepository extends JpaRepository<CheckInRecord, Long> {
    List<CheckInRecord> findByBookingCodeOrderByIdAsc(String bookingCode);

    Optional<CheckInRecord> findByBookingCodeAndIdNumber(String bookingCode, String idNumber);

    Optional<CheckInRecord> findByBoardingPassCode(String boardingPassCode);

    List<CheckInRecord> findByFlightNumberAndFlightDateOrderBySequenceNumberAscIdAsc(
            String flightNumber, LocalDate flightDate);

    List<CheckInRecord> findByFlightDateOrderByIdAsc(LocalDate flightDate);

    long countByFlightNumberAndFlightDateAndCheckinStatusIn(
            String flightNumber, LocalDate flightDate, Collection<String> statuses);
}
