package com.flight.booking.service;

import com.flight.booking.entity.Flight;
import java.util.List;

public interface FlightService {
    List<Flight> getAllFlights();
    Flight getFlightById(Long id);
    Flight saveFlight(Flight flight);
    void updateFlightStatus(Long id, String status);
    void deleteFlight(Long id);
    List<Flight> getUpcomingFlights();
}

