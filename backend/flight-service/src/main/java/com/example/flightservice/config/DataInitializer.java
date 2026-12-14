package com.example.flightservice.config;

import com.example.flightservice.model.Airport;
import com.example.flightservice.repository.AirportRepository;
import com.example.flightservice.service.FlightSyncService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Khi khởi động: bảo đảm có sân bay, rồi kéo lịch bay từ airline-api (xem FlightSyncService).
 * Dữ liệu chuyến bay KHÔNG còn sinh ở đây: nguồn chính là airline-api, dữ liệu mẫu dự phòng
 * nằm ở SampleFlightDataProvider. Xem docs/du-lieu-kich-ban.md
 */
@Component
public class DataInitializer implements CommandLineRunner {
    private final AirportRepository airportRepository;
    private final FlightSyncService syncService;

    public DataInitializer(AirportRepository airportRepository, FlightSyncService syncService) {
        this.airportRepository = airportRepository;
        this.syncService = syncService;
    }

    @Override
    public void run(String... args) {
        ensureAirport("SGN", "Sân bay Tân Sơn Nhất", "TP. Hồ Chí Minh");
        ensureAirport("HAN", "Sân bay Nội Bài", "Hà Nội");
        ensureAirport("DAD", "Sân bay Đà Nẵng", "Đà Nẵng");
        ensureAirport("PQC", "Sân bay Phú Quốc", "Phú Quốc");
        syncService.sync();
    }

    private void ensureAirport(String code, String name, String city) {
        if (airportRepository.findByCode(code).isEmpty()) {
            Airport airport = new Airport();
            airport.setCode(code);
            airport.setName(name);
            airport.setCity(city);
            airportRepository.save(airport);
        }
    }
}
