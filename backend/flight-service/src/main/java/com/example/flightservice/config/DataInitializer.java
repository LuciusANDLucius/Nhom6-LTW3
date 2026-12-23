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
        ensureAirport("SGN", "Sân bay Quốc tế Tân Sơn Nhất", "TP. Hồ Chí Minh");
        ensureAirport("HAN", "Sân bay Quốc tế Nội Bài", "Hà Nội");
        ensureAirport("DAD", "Sân bay Quốc tế Đà Nẵng", "Đà Nẵng");
        ensureAirport("PQC", "Sân bay Quốc tế Phú Quốc", "Phú Quốc");
        ensureAirport("CXR", "Sân bay Quốc tế Cam Ranh", "Nha Trang");
        ensureAirport("DLI", "Sân bay Liên Khương", "Đà Lạt");
        ensureAirport("HPH", "Sân bay Quốc tế Cát Bi", "Hải Phòng");
        ensureAirport("VCA", "Sân bay Quốc tế Cần Thơ", "Cần Thơ");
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
