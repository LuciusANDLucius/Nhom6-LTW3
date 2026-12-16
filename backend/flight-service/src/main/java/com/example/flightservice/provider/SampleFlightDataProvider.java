package com.example.flightservice.provider;

import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Dữ liệu mẫu cục bộ, dùng làm dự phòng khi airline-api không dùng được và flight_db còn trống.
 * Cùng số hiệu chuyến và cùng khung giờ với airline-api (nhưng giá không dao động theo ngày),
 * nên khi airline-api sống lại thì dữ liệu được cập nhật đè lên đúng các chuyến này.
 */
@Component
public class SampleFlightDataProvider implements FlightDataProvider {
    // {đi, đến, giá cơ bản, số phút bay}
    private static final Object[][] ROUTES = {
            {"SGN", "HAN", 1290000L, 130}, {"HAN", "SGN", 1290000L, 130},
            {"SGN", "DAD", 990000L, 85},   {"DAD", "SGN", 990000L, 85},
            {"HAN", "DAD", 890000L, 80},   {"DAD", "HAN", 890000L, 80},
            {"SGN", "PQC", 790000L, 60},   {"PQC", "SGN", 790000L, 60},
    };
    private static final int[][] TIMES = {{6, 15}, {10, 30}, {15, 45}};
    private static final double[] FACTOR = {1.0, 1.25, 1.1};

    private final LocalDateTime soonDeparture;

    public SampleFlightDataProvider() {
        LocalDateTime t = LocalDateTime.now().plusHours(2).withSecond(0).withNano(0);
        this.soonDeparture = t.withMinute(t.getMinute() / 5 * 5);
    }

    @Override
    public String sourceName() {
        return "SCENARIO";
    }

    @Override
    public List<FlightData> fetch(LocalDate dateFrom, LocalDate dateTo) {
        List<FlightData> list = new ArrayList<>();
        LocalDate day3 = LocalDate.now().plusDays(3);
        for (LocalDate d = dateFrom; !d.isAfter(dateTo); d = d.plusDays(1)) {
            for (int r = 0; r < ROUTES.length; r++) {
                for (int t = 0; t < TIMES.length; t++) {
                    long fare = Math.round((Long) ROUTES[r][2] * FACTOR[t] / 1000) * 1000;
                    list.add(flight("VV" + (101 + r * TIMES.length + t), (String) ROUTES[r][0],
                            (String) ROUTES[r][1], d.atTime(TIMES[t][0], TIMES[t][1]),
                            (Integer) ROUTES[r][3], fare, "SCHEDULED", null, 0));
                }
            }
            // Chuyến kịch bản (SGN -> HAN)
            if (d.equals(day3)) {
                list.add(flight("VV901", "SGN", "HAN", d.atTime(8, 0), 130, 1450000, "SCHEDULED", null, 0));
                list.add(flight("VV903", "SGN", "HAN", d.atTime(12, 30), 130, 1350000, "DELAYED",
                        "Thời tiết xấu tại sân bay đi", 30));
                list.add(flight("VV904", "SGN", "HAN", d.atTime(14, 0), 130, 1350000, "CANCELLED",
                        "Hãng hủy chuyến do điều chỉnh khai thác", 0));
                list.add(flight("VV905", "SGN", "HAN", d.atTime(19, 30), 130, 1250000, "SCHEDULED", null, 0));
            }
            if (d.equals(soonDeparture.toLocalDate())) {
                list.add(flight("VV902", "SGN", "HAN", soonDeparture, 130, 1390000, "SCHEDULED", null, 0));
            }
        }
        return list;
    }

    private FlightData flight(String number, String from, String to, LocalDateTime dep, int minutes,
                              long fare, String status, String reason, int delayMinutes) {
        String phase = "CANCELLED".equals(status) ? "CANCELLED" : "SCHEDULED";
        return new FlightData(number + "-" + dep.toLocalDate(), number, "Vi Vu Air", from, to, dep,
                dep.plusMinutes(minutes), fare, status, reason,
                "VN-A601", "Airbus A321neo", 1, "G01", delayMinutes, phase, null);
    }
}
