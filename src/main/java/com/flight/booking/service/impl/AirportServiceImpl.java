package com.flight.booking.service.impl;

import com.flight.booking.entity.Airport;
import com.flight.booking.repository.AirportRepository;
import com.flight.booking.service.AirportService;
import com.flight.booking.service.TaxFeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class AirportServiceImpl implements AirportService {

    private final AirportRepository airportRepository;
    private final TaxFeeService taxFeeService;

    @Override
    @Transactional(readOnly = true)
    public List<Airport> getAllAirports() {
        return airportRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Airport getAirportById(Long id) {
        return airportRepository.findById(id).orElse(null);
    }

    @Override
    public Airport saveAirport(Airport airport) {
        if (airport.getPassengerServiceFee() == null) airport.setPassengerServiceFee(100000.0);
        if (airport.getSecurityScreeningFee() == null) airport.setSecurityScreeningFee(20000.0);
        if (airport.getInfrastructureFee() == null) airport.setInfrastructureFee(50000.0);
        if (airport.getGroundServiceFee() == null) airport.setGroundServiceFee(30000.0);
        if (airport.getAirportGroup() == null || airport.getAirportGroup().isBlank()) {
            airport.setAirportGroup("GROUP_A");
        }
        Airport saved = airportRepository.save(airport);
        taxFeeService.recalculateAllFlightsPricing();
        return saved;
    }

    @Override
    public void deleteAirport(Long id) {
        airportRepository.deleteById(id);
    }
}
