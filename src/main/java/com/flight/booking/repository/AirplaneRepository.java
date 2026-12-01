package com.flight.booking.repository;

import com.flight.booking.entity.Airplane;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface AirplaneRepository extends JpaRepository<Airplane, Long> {
    Optional<Airplane> findByCode(String code);
    List<Airplane> findByAirlineId(Long airlineId);
}

