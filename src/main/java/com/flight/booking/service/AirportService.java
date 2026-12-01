package com.flight.booking.service;

import com.flight.booking.entity.Airport;
import java.util.List;

public interface AirportService {
    List<Airport> getAllAirports();
    Airport getAirportById(Long id);
    Airport saveAirport(Airport airport);
    void deleteAirport(Long id);
}

