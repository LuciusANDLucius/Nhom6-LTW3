package com.flight.booking.service;

import com.flight.booking.entity.Airplane;
import java.util.List;

public interface AirplaneService {
    List<Airplane> getAllAirplanes();
    Airplane getAirplaneById(Long id);
    Airplane saveAirplane(Airplane airplane);
    void deleteAirplane(Long id);
}

