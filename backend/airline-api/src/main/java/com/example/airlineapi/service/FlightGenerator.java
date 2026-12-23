package com.example.airlineapi.service;

import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.model.OperationPhase;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Random;

/**
 * Sinh lịch bay hằng ngày theo TỪNG MÁY BAY (aircraft daily rotation) một cách tất định:
 * - Mỗi máy bay có chuỗi chặng liên tiếp trong ngày (sân bay đến chặng trước = sân bay đi chặng sau).
 * - Một số chặng có delay tất định theo hạt giống (số hiệu, ngày) để mô phỏng khai thác thực tế.
 * - Vẫn giữ nguyên bộ chuyến kịch bản VV901..VV905 để không ảnh hưởng kịch bản kiểm thử cũ.
 */
@Service
public class FlightGenerator {
    public static final String AIRLINE = "Vi Vu Air";

    public record AircraftSpec(String code, String type, String homeBase) {}

    public record LegTemplate(
            String aircraftCode,
            String aircraftType,
            int legSequence,
            String flightNumber,
            String from,
            String to,
            int depHour,
            int depMinute,
            int durationMinutes,
            long baseFare,
            double timeFactor,
            String gate) {}

    private static final List<AircraftSpec> FLEET = List.of(
            new AircraftSpec("VN-A601", "Airbus A321neo", "SGN"),
            new AircraftSpec("VN-A602", "Airbus A321neo", "HAN"),
            new AircraftSpec("VN-A603", "Airbus A320neo", "DAD"),
            new AircraftSpec("VN-A604", "Airbus A320neo", "SGN"),
            new AircraftSpec("VN-A605", "Airbus A320", "SGN"),
            new AircraftSpec("VN-A606", "Boeing 787-9", "SGN"),
            new AircraftSpec("VN-A607", "Airbus A320", "CXR"),
            new AircraftSpec("VN-A608", "Airbus A321", "HAN")
    );

    // Chặng hằng ngày khép kín cho 6 máy bay (tổng 32 chặng/ngày)
    private static final List<LegTemplate> DAILY_ROTATIONS = List.of(
            // VN-A601 (Airbus A321neo): trục chính SGN <-> HAN (5 chặng/ngày)
            new LegTemplate("VN-A601", "Airbus A321neo", 1, "VV101", "SGN", "HAN", 6, 15, 130, 1290000L, 1.0, "G01"),
            new LegTemplate("VN-A601", "Airbus A321neo", 2, "VV104", "HAN", "SGN", 9, 20, 130, 1290000L, 1.15, "G04"),
            new LegTemplate("VN-A601", "Airbus A321neo", 3, "VV102", "SGN", "HAN", 12, 30, 130, 1290000L, 1.25, "G02"),
            new LegTemplate("VN-A601", "Airbus A321neo", 4, "VV105", "HAN", "SGN", 15, 35, 130, 1290000L, 1.1, "G05"),
            new LegTemplate("VN-A601", "Airbus A321neo", 5, "VV103", "SGN", "HAN", 18, 45, 130, 1290000L, 1.15, "G03"),

            // VN-A602 (Airbus A321neo): trục ngược HAN <-> SGN (5 chặng/ngày)
            new LegTemplate("VN-A602", "Airbus A321neo", 1, "VV106", "HAN", "SGN", 6, 30, 130, 1290000L, 1.0, "G06"),
            new LegTemplate("VN-A602", "Airbus A321neo", 2, "VV107", "SGN", "HAN", 9, 40, 130, 1290000L, 1.2, "G07"),
            new LegTemplate("VN-A602", "Airbus A321neo", 3, "VV108", "HAN", "SGN", 12, 50, 130, 1290000L, 1.2, "G08"),
            new LegTemplate("VN-A602", "Airbus A321neo", 4, "VV109", "SGN", "HAN", 16, 0, 130, 1290000L, 1.1, "G09"),
            new LegTemplate("VN-A602", "Airbus A321neo", 5, "VV110", "HAN", "SGN", 19, 15, 130, 1290000L, 1.05, "G10"),

            // VN-A603 (Airbus A320neo): trục SGN -> DAD -> HAN -> DAD -> SGN -> DAD -> SGN (6 chặng/ngày)
            new LegTemplate("VN-A603", "Airbus A320neo", 1, "VV111", "SGN", "DAD", 6, 15, 85, 990000L, 1.0, "G11"),
            new LegTemplate("VN-A603", "Airbus A320neo", 2, "VV112", "DAD", "HAN", 8, 30, 80, 890000L, 1.05, "G02"),
            new LegTemplate("VN-A603", "Airbus A320neo", 3, "VV113", "HAN", "DAD", 10, 40, 80, 890000L, 1.2, "G03"),
            new LegTemplate("VN-A603", "Airbus A320neo", 4, "VV114", "DAD", "SGN", 12, 50, 85, 990000L, 1.2, "G04"),
            new LegTemplate("VN-A603", "Airbus A320neo", 5, "VV115", "SGN", "DAD", 15, 15, 85, 990000L, 1.1, "G12"),
            new LegTemplate("VN-A603", "Airbus A320neo", 6, "VV116", "DAD", "SGN", 17, 30, 85, 990000L, 1.1, "G05"),

            // VN-A604 (Airbus A320neo): trục HAN -> DAD -> SGN -> DAD -> HAN -> DAD -> HAN (6 chặng/ngày)
            new LegTemplate("VN-A604", "Airbus A320neo", 1, "VV117", "HAN", "DAD", 6, 45, 80, 890000L, 1.0, "G07"),
            new LegTemplate("VN-A604", "Airbus A320neo", 2, "VV118", "DAD", "SGN", 8, 55, 85, 990000L, 1.05, "G06"),
            new LegTemplate("VN-A604", "Airbus A320neo", 3, "VV119", "SGN", "DAD", 11, 20, 85, 990000L, 1.25, "G13"),
            new LegTemplate("VN-A604", "Airbus A320neo", 4, "VV120", "DAD", "HAN", 13, 35, 80, 890000L, 1.2, "G01"),
            new LegTemplate("VN-A604", "Airbus A320neo", 5, "VV121", "HAN", "DAD", 15, 50, 80, 890000L, 1.1, "G08"),
            new LegTemplate("VN-A604", "Airbus A320neo", 6, "VV122", "DAD", "HAN", 18, 0, 80, 890000L, 1.1, "G02"),

            // VN-A605 (Airbus A320): trục nghỉ dưỡng SGN <-> PQC (8 chặng/ngày)
            new LegTemplate("VN-A605", "Airbus A320", 1, "VV123", "SGN", "PQC", 7, 0, 60, 790000L, 1.0, "G14"),
            new LegTemplate("VN-A605", "Airbus A320", 2, "VV124", "PQC", "SGN", 8, 50, 60, 790000L, 1.05, "G01"),
            new LegTemplate("VN-A605", "Airbus A320", 3, "VV125", "SGN", "PQC", 10, 45, 60, 790000L, 1.25, "G15"),
            new LegTemplate("VN-A605", "Airbus A320", 4, "VV126", "PQC", "SGN", 12, 35, 60, 790000L, 1.2, "G02"),
            new LegTemplate("VN-A605", "Airbus A320", 5, "VV127", "SGN", "PQC", 14, 40, 60, 790000L, 1.15, "G14"),
            new LegTemplate("VN-A605", "Airbus A320", 6, "VV128", "PQC", "SGN", 16, 30, 60, 790000L, 1.1, "G01"),
            new LegTemplate("VN-A605", "Airbus A320", 7, "VV129", "SGN", "PQC", 18, 30, 60, 790000L, 1.05, "G15"),
            new LegTemplate("VN-A605", "Airbus A320", 8, "VV130", "PQC", "SGN", 20, 20, 60, 790000L, 1.0, "G02"),

            // VN-A606 (Boeing 787-9): tàu bay thân rộng tăng cường SGN <-> HAN (2 chặng/ngày)
            new LegTemplate("VN-A606", "Boeing 787-9", 1, "VV131", "SGN", "HAN", 7, 30, 125, 1490000L, 1.15, "G16"),
            new LegTemplate("VN-A606", "Boeing 787-9", 2, "VV132", "HAN", "SGN", 11, 0, 125, 1490000L, 1.15, "G11")
    );

    private static final String[] DELAY_REASONS = {
            "Chờ máy bay chặng trước quay đầu",
            "Điều tiết không lưu tại sân bay đến",
            "Kiểm tra kỹ thuật định kỳ trước khi bay",
            "Thời tiết xấu tại sân bay đi"
    };

    // Giờ cất cánh của chuyến VV902 ("sắp bay"): chốt một lần lúc khởi động = bây giờ + 2 giờ, làm tròn 5 phút
    private final LocalDateTime soonDeparture;

    public FlightGenerator() {
        LocalDateTime t = LocalDateTime.now().plusHours(2).withSecond(0).withNano(0);
        this.soonDeparture = t.withMinute(t.getMinute() / 5 * 5);
    }

    public List<AircraftSpec> fleet() {
        return FLEET;
    }

    public AircraftSpec findAircraft(String aircraftCode) {
        if (aircraftCode == null) return null;
        return FLEET.stream()
                .filter(a -> a.code().equalsIgnoreCase(aircraftCode.trim()))
                .findFirst()
                .orElse(null);
    }

    /** Toàn bộ chuyến của một ngày (chặng hằng ngày theo máy bay + chuyến kịch bản). */
    public List<FlightData> baseFlightsOn(LocalDate date) {
        List<FlightData> list = new ArrayList<>();

        for (LegTemplate leg : DAILY_ROTATIONS) {
            LocalDateTime scheduledDep = date.atTime(leg.depHour(), leg.depMinute());
            long fare = fare(leg.baseFare(), leg.timeFactor(), leg.flightNumber(), date);

            // Tạo delay tất định cho ~12% các chặng từ chặng 2 trở đi (giữ VV101 luôn đúng giờ cho demo chuẩn)
            int delayMinutes = 0;
            String status = "SCHEDULED";
            String reason = null;
            if (leg.legSequence() >= 2 && !"VV101".equals(leg.flightNumber())) {
                Random delayRnd = new Random(Objects.hash("delay", leg.flightNumber(), date.toString()));
                if (delayRnd.nextInt(100) < 12) {
                    delayMinutes = (delayRnd.nextInt(3) + 1) * 15;   // 15, 30 hoặc 45 phút
                    status = "DELAYED";
                    reason = DELAY_REASONS[delayRnd.nextInt(DELAY_REASONS.length)];
                }
            }

            LocalDateTime dep = scheduledDep.plusMinutes(delayMinutes);
            list.add(flight(leg.flightNumber(), leg.from(), leg.to(), dep, leg.durationMinutes(),
                    fare, status, reason, leg.aircraftCode(), leg.aircraftType(), leg.legSequence(),
                    leg.gate(), delayMinutes));
        }

        // Chuyến kịch bản (tuyến SGN -> HAN). Ngày tính theo "hôm nay + n".
        LocalDate day3 = LocalDate.now().plusDays(3);
        if (date.equals(day3)) {
            list.add(flight("VV901", "SGN", "HAN", date.atTime(8, 0), 130, 1450000, "SCHEDULED", null,
                    "VN-A606", "Boeing 787-9", 3, "G16", 0));
            list.add(flight("VV903", "SGN", "HAN", date.atTime(12, 30), 130, 1350000, "DELAYED",
                    "Thời tiết xấu tại sân bay đi", "VN-A606", "Boeing 787-9", 4, "G17", 30));
            list.add(flight("VV904", "SGN", "HAN", date.atTime(14, 0), 130, 1350000, "CANCELLED",
                    "Hãng hủy chuyến do điều chỉnh khai thác", "VN-A606", "Boeing 787-9", 5, "G17", 0));
            list.add(flight("VV905", "SGN", "HAN", date.atTime(19, 30), 130, 1250000, "SCHEDULED", null,
                    "VN-A606", "Boeing 787-9", 6, "G16", 0));
        }
        if (date.equals(soonDeparture.toLocalDate())) {
            list.add(flight("VV902", "SGN", "HAN", soonDeparture, 130, 1390000, "SCHEDULED", null,
                    "VN-A606", "Boeing 787-9", 3, "G18", 0));
        }

        list.sort((a, b) -> a.departureTime().compareTo(b.departureTime()));
        return list;
    }

    // Giá lệch -10%..+10% quanh giá gốc, hạt giống cố định theo (số hiệu, ngày) nên luôn cho cùng kết quả
    private long fare(long baseFare, double timeFactor, String flightNumber, LocalDate date) {
        Random rnd = new Random(Objects.hash(flightNumber, date.toString()));
        int variation = rnd.nextInt(21) - 10;
        return Math.round(baseFare * timeFactor * (100 + variation) / 100.0 / 1000) * 1000;
    }

    private FlightData flight(String number, String from, String to, LocalDateTime dep, int minutes,
                              long fare, String status, String reason,
                              String aircraftCode, String aircraftType, Integer legSequence,
                              String gate, int delayMinutes) {
        LocalDate originalDate = dep.minusMinutes(delayMinutes).toLocalDate();
        String id = number + "-" + originalDate;
        LocalDateTime arr = dep.plusMinutes(minutes);
        OperationPhase phase = OperationPhase.estimate(status, dep, arr, LocalDateTime.now());
        return new FlightData(
                id, number, AIRLINE, from, to, dep, arr, fare, status, reason,
                aircraftCode, aircraftType, legSequence, gate,
                "DELAYED".equals(status) || delayMinutes > 0, delayMinutes,
                phase.name(), phase.label(), null, LocalDateTime.now(),
                "PUBLISHED", null, null, null, false,
                phase.nextAllowedPhases().stream().map(Enum::name).toList());
    }
}
