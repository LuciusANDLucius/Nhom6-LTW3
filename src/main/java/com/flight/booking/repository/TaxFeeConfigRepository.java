package com.flight.booking.repository;

import com.flight.booking.entity.TaxFeeConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface TaxFeeConfigRepository extends JpaRepository<TaxFeeConfig, Long> {
    Optional<TaxFeeConfig> findByCode(String code);
    List<TaxFeeConfig> findByStatus(String status);
    List<TaxFeeConfig> findByCategoryAndStatus(String category, String status);
    List<TaxFeeConfig> findByAirportId(Long airportId);
    List<TaxFeeConfig> findByAirlineId(Long airlineId);
}
