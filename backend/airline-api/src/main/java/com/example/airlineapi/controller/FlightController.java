package com.example.airlineapi.controller;

import com.example.airlineapi.dto.AircraftMonthlyScheduleResponse;
import com.example.airlineapi.dto.AircraftScheduleResponse;
import com.example.airlineapi.dto.AircraftSummary;
import com.example.airlineapi.dto.AirportData;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.service.FlightCatalogService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/v1")
public class FlightController {
    private static final int MAX_RANGE_DAYS = 31;

    private final FlightCatalogService catalog;

    public FlightController(FlightCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP");
    }

    @GetMapping("/airports")
    public List<AirportData> airports() {
        return List.of(
                new AirportData("SGN", "Sân bay Quốc tế Tân Sơn Nhất", "TP. Hồ Chí Minh"),
                new AirportData("HAN", "Sân bay Quốc tế Nội Bài", "Hà Nội"),
                new AirportData("DAD", "Sân bay Quốc tế Đà Nẵng", "Đà Nẵng"),
                new AirportData("PQC", "Sân bay Quốc tế Phú Quốc", "Phú Quốc"),
                new AirportData("CXR", "Sân bay Quốc tế Cam Ranh", "Nha Trang"),
                new AirportData("DLI", "Sân bay Liên Khương", "Đà Lạt"),
                new AirportData("HPH", "Sân bay Quốc tế Cát Bi", "Hải Phòng"),
                new AirportData("VCA", "Sân bay Quốc tế Cần Thơ", "Cần Thơ"));
    }

    /**
     * /v1/flights?from=SGN&to=HAN&date=2026-12-20            (một ngày)
     * /v1/flights?dateFrom=2026-12-20&dateTo=2027-01-10      (khoảng ngày, tối đa 31 ngày; from/to/aircraftCode tùy chọn)
     */
    @GetMapping("/flights")
    public List<FlightData> flights(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String aircraftCode,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo) {
        if (date != null) {
            dateFrom = date;
            dateTo = date;
        }
        if (dateFrom == null || dateTo == null) {
            throw new BadRequestException("Cần date hoặc cả dateFrom và dateTo");
        }
        if (dateTo.isBefore(dateFrom)) {
            throw new BadRequestException("dateTo phải sau hoặc bằng dateFrom");
        }
        if (ChronoUnit.DAYS.between(dateFrom, dateTo) >= MAX_RANGE_DAYS) {
            throw new BadRequestException("Khoảng ngày tối đa " + MAX_RANGE_DAYS + " ngày");
        }
        if (dateFrom.isBefore(LocalDate.now().minusDays(1)) || dateTo.isAfter(LocalDate.now().plusDays(365))) {
            throw new BadRequestException("Chỉ hỗ trợ ngày từ hôm qua đến 365 ngày tới");
        }
        from = normalize(from);
        to = normalize(to);
        return catalog.search(from, to, dateFrom, dateTo, aircraftCode);
    }

    @GetMapping("/flights/{flightNumber}")
    public FlightData flight(@PathVariable String flightNumber,
                             @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return catalog.find(flightNumber.trim().toUpperCase(), date);
    }

    /** Danh sách đội tàu bay của hãng kèm tiến trình khai thác hiện tại trong ngày (mặc định hôm nay). */
    @GetMapping("/aircraft")
    public List<AircraftSummary> aircraft(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return catalog.listAircraft(date);
    }

    /** Lịch chặng hằng ngày của 1 máy bay cụ thể (có delay không, tiến trình đang khai thác thế nào). */
    @GetMapping("/aircraft/{aircraftCode}/schedule")
    public AircraftScheduleResponse aircraftSchedule(
            @PathVariable String aircraftCode,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return catalog.getAircraftSchedule(aircraftCode, date);
    }

    /** Lịch trình hằng tháng của 1 máy bay cụ thể (?month=YYYY-MM, mặc định tháng hiện tại). */
    @GetMapping("/aircraft/{aircraftCode}/schedule/monthly")
    public AircraftMonthlyScheduleResponse aircraftMonthlySchedule(
            @PathVariable String aircraftCode,
            @RequestParam(required = false) String month) {
        YearMonth ym = parseYearMonth(month);
        return catalog.getAircraftMonthlySchedule(aircraftCode, ym);
    }

    private YearMonth parseYearMonth(String raw) {
        if (raw == null || raw.isBlank()) return YearMonth.now();
        try {
            return YearMonth.parse(raw.trim());
        } catch (RuntimeException e) {
            throw new BadRequestException("Định dạng tháng không hợp lệ, cần YYYY-MM (VD: 2027-01)");
        }
    }

    private String normalize(String airportCode) {
        if (airportCode == null || airportCode.isBlank()) {
            return null;
        }
        String code = airportCode.trim().toUpperCase();
        if (!code.matches("[A-Z]{3}")) {
            throw new BadRequestException("Mã sân bay phải gồm 3 chữ cái");
        }
        return code;
    }
}
