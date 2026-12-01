package com.flight.booking.service.impl;

import com.flight.booking.entity.Airplane;
import com.flight.booking.repository.AirplaneRepository;
import com.flight.booking.service.AirplaneService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class AirplaneServiceImpl implements AirplaneService {

    private final AirplaneRepository airplaneRepository;

    @Override
    @Transactional(readOnly = true)
    public List<Airplane> getAllAirplanes() {
        return airplaneRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Airplane getAirplaneById(Long id) {
        return airplaneRepository.findById(id).orElse(null);
    }

    @Override
    public Airplane saveAirplane(Airplane airplane) {
        return airplaneRepository.save(airplane);
    }

    @Override
    public void deleteAirplane(Long id) {
        airplaneRepository.deleteById(id);
    }
}

