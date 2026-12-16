package com.example.flightservice.service;

import com.example.flightservice.exception.AirportNotFoundException;
import com.example.flightservice.exception.BadRequestException;
import com.example.flightservice.model.Airport;
import com.example.flightservice.repository.AirportRepository;
import com.example.flightservice.repository.FlightRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AirportService {
    private final AirportRepository airportRepository;
    private final FlightRepository flightRepository;

    public AirportService(AirportRepository airportRepository, FlightRepository flightRepository) {
        this.airportRepository = airportRepository;
        this.flightRepository = flightRepository;
    }

    public List<Airport> getAll() {
        return airportRepository.findAll();
    }

    public Airport getById(Long id) {
        return airportRepository.findById(id)
                .orElseThrow(() -> new AirportNotFoundException("Không tìm thấy Airport có id = " + id));
    }

    public Airport create(Airport airport) {
        String code = normalizeCode(airport.getCode());
        if (airportRepository.findByCode(code).isPresent()) {
            throw new BadRequestException("Mã sân bay '" + code + "' đã tồn tại!");
        }
        airport.setCode(code);
        validateTextFields(airport);
        return airportRepository.save(airport);
    }

    public Airport update(Long id, Airport updated) {
        Airport existing = getById(id);
        String code = normalizeCode(updated.getCode());
        airportRepository.findByCode(code).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw new BadRequestException("Mã sân bay '" + code + "' đã được dùng cho sân bay khác!");
            }
        });
        validateTextFields(updated);
        existing.setCode(code);
        existing.setName(updated.getName().trim());
        existing.setCity(updated.getCity().trim());
        return airportRepository.save(existing);
    }

    public void delete(Long id) {
        getById(id);
        if (flightRepository.existsByDepartureAirportIdOrArrivalAirportId(id, id)) {
            throw new BadRequestException("Không thể xóa sân bay đang được sử dụng bởi chuyến bay!");
        }
        airportRepository.deleteById(id);
    }

    private String normalizeCode(String code) {
        if (code == null || code.trim().length() != 3) {
            throw new BadRequestException("Mã sân bay (IATA) phải gồm đúng 3 ký tự!");
        }
        return code.trim().toUpperCase();
    }

    private void validateTextFields(Airport airport) {
        if (airport.getName() == null || airport.getName().isBlank()) {
            throw new BadRequestException("Tên sân bay không được để trống!");
        }
        if (airport.getCity() == null || airport.getCity().isBlank()) {
            throw new BadRequestException("Tên thành phố không được để trống!");
        }
        airport.setName(airport.getName().trim());
        airport.setCity(airport.getCity().trim());
    }
}
