package com.example.airlineapi.config;

import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.model.AirlineSeatRecord;
import com.example.airlineapi.model.CheckInRecord;
import com.example.airlineapi.model.FlightRecord;
import com.example.airlineapi.repository.AirlineSeatRepository;
import com.example.airlineapi.repository.CheckInRepository;
import com.example.airlineapi.repository.FlightRepository;
import com.example.airlineapi.service.FlightGenerator;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Nạp bộ dữ liệu chuẩn 400 chuyến bay nội địa (2026-12-21 -> 2027-02-11) và hồ sơ Check-in DCS mẫu
 * từ classpath:seed/domestic_dataset.json vào airline_db một cách idempotent.
 * - Không ghi đè chuyến bay đã tồn tại (giữ nguyên chỉnh sửa tay của admin).
 * - Nếu ngày hiện tại vượt quá 2027-02-11 mới tự sinh bổ sung bằng FlightGenerator.
 */
@Component
@Order(2)
public class FlightSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(FlightSeeder.class);
    private static final String[] SEAT_COLS = {"A", "B", "C", "D", "E", "F"};

    private final FlightGenerator generator;
    private final FlightRepository repository;
    private final CheckInRepository checkInRepository;
    private final AirlineSeatRepository seatRepository;
    private final ObjectMapper objectMapper;

    @Value("${airline-api.seed-days:53}")
    private int seedDays;

    @Value("${airline-api.seed-until:2027-02-11}")
    private String seedUntilStr;

    public FlightSeeder(FlightGenerator generator,
                        FlightRepository repository,
                        CheckInRepository checkInRepository,
                        AirlineSeatRepository seatRepository,
                        ObjectMapper objectMapper) {
        this.generator = generator;
        this.repository = repository;
        this.checkInRepository = checkInRepository;
        this.seatRepository = seatRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(ApplicationArguments args) {
        seed();
    }

    @Scheduled(cron = "0 10 0 * * *")
    public void nightlyTopUp() {
        seed();
    }

    /** Trả về số chuyến mới được thêm vào DB. */
    public synchronized int seed() {
        int addedFromDataset = seedFromDomesticDataset();
        int addedFallback = 0;

        LocalDate datasetEnd = parseEndDate(seedUntilStr, LocalDate.of(2027, 2, 11));
        LocalDate today = LocalDate.now();
        // Chỉ sinh bổ sung động nếu thiếu dataset hoặc hệ thống chạy sang ngày sau 2027-02-11
        if (repository.count() == 0 || today.isAfter(datasetEnd)) {
            LocalDate start = today.isAfter(datasetEnd) ? datasetEnd.plusDays(1) : today;
            LocalDate end = today.plusDays(Math.max(1, seedDays) - 1L);
            if (end.isBefore(datasetEnd)) {
                end = datasetEnd;
            }
            addedFallback = seedGeneratedRange(start, end);
        }

        int totalAdded = addedFromDataset + addedFallback;
        log.info("Khởi tạo airline_db tới {}: thêm {} chuyến mới (tổng {} chuyến, {} hồ sơ check-in)",
                datasetEnd, totalAdded, repository.count(), checkInRepository.count());
        return totalAdded;
    }

    private int seedFromDomesticDataset() {
        ClassPathResource res = new ClassPathResource("seed/domestic_dataset.json");
        if (!res.exists()) {
            return 0;
        }
        int addedFlights = 0;
        int addedCheckins = 0;
        try (InputStream is = res.getInputStream()) {
            JsonNode root = objectMapper.readTree(is);

            // 1. Nạp 400 chuyến bay
            JsonNode flightsArr = root.path("flights");
            if (flightsArr.isArray()) {
                List<FlightRecord> batch = new ArrayList<>();
                for (JsonNode n : flightsArr) {
                    String fid = n.path("flight_id").asText();
                    if (fid.isBlank() || repository.findByFlightId(fid).isPresent()) {
                        continue;
                    }
                    FlightRecord rec = FlightRecord.fromSeed(
                            fid,
                            n.path("flight_number").asText(),
                            n.path("airline").asText("Vi Vu Air"),
                            LocalDate.parse(n.path("flight_date").asText()),
                            n.path("departure_airport").asText(),
                            n.path("arrival_airport").asText(),
                            parseDateTime(n.path("original_departure_time")),
                            parseDateTime(n.path("departure_time")),
                            parseDateTime(n.path("arrival_time")),
                            parseDateTime(n.path("actual_departure_time")),
                            parseDateTime(n.path("actual_arrival_time")),
                            n.path("base_fare").asLong(1000000L),
                            n.path("status").asText("SCHEDULED"),
                            textOrNull(n.path("status_reason")),
                            textOrNull(n.path("delay_code")),
                            textOrNull(n.path("aircraft_code")),
                            textOrNull(n.path("aircraft_type")),
                            n.path("leg_sequence").isNumber() ? n.path("leg_sequence").asInt() : null,
                            textOrNull(n.path("gate")),
                            n.path("delay_minutes").asInt(0),
                            n.path("operation_phase").asText("SCHEDULED"),
                            textOrNull(n.path("operation_note")),
                            n.path("operation_manual").asBoolean(false),
                            n.path("publish_status").asText(FlightRecord.PUBLISH_PUBLISHED),
                            n.path("flight_closed").asBoolean(false),
                            parseDateTime(n.path("flight_closed_at")),
                            textOrNull(n.path("flight_closed_by")));
                    batch.add(rec);
                }
                if (!batch.isEmpty()) {
                    repository.saveAll(batch);
                    addedFlights = batch.size();
                }
            }

            // 2. Nạp 34 hồ sơ Check-in DCS mẫu + đánh dấu ghế BOOKED trong airline_seats
            JsonNode checkinsArr = root.path("checkins");
            if (checkinsArr.isArray()) {
                LocalDateTime now = LocalDateTime.now();
                Set<String> flightsNeedingSeats = new HashSet<>();
                List<CheckInRecord> newlyAdded = new ArrayList<>();

                for (JsonNode c : checkinsArr) {
                    String bookingCode = c.path("booking_code").asText();
                    String idNumber = c.path("id_number").asText();
                    if (bookingCode.isBlank() || idNumber.isBlank()) continue;
                    if (checkInRepository.findByBookingCodeAndIdNumber(bookingCode, idNumber).isPresent()) {
                        continue;
                    }
                    CheckInRecord r = new CheckInRecord();
                    r.setBookingCode(bookingCode);
                    r.setPassengerName(c.path("passenger_name").asText());
                    r.setIdNumber(idNumber);
                    r.setFlightId(textOrNull(c.path("flight_id")));
                    r.setFlightNumber(c.path("flight_number").asText());
                    r.setFlightDate(LocalDate.parse(c.path("flight_date").asText()));
                    r.setDepartureAirport(c.path("departure_airport").asText());
                    r.setArrivalAirport(c.path("arrival_airport").asText());
                    r.setDepartureTime(parseDateTime(c.path("departure_time")));
                    r.setSeatNumber(textOrNull(c.path("seat_number")));
                    r.setFareClass(textOrNull(c.path("fare_class")));
                    r.setTicketStatus(c.path("ticket_status").asText("ACTIVE"));
                    r.setCheckinStatus(c.path("checkin_status").asText("NOT_CHECKED_IN"));
                    r.setBoardingPassCode(textOrNull(c.path("boarding_pass_code")));
                    r.setSequenceNumber(c.path("sequence_number").isNumber() ? c.path("sequence_number").asInt() : null);
                    r.setGate(textOrNull(c.path("gate")));
                    r.setBoardingTime(parseDateTime(c.path("boarding_time")));
                    r.setCheckedBaggageCount(c.path("checked_baggage_count").asInt(0));
                    r.setCheckedBaggageWeightKg(c.path("checked_baggage_weight_kg").asDouble(0.0));
                    r.setBaggageAllowanceKg(c.path("baggage_allowance_kg").asInt(0));
                    r.setExcessBaggageFee(c.path("excess_baggage_fee").asLong(0L));
                    r.setBagTagCode(textOrNull(c.path("bag_tag_code")));
                    r.setSpecialServiceCode(c.path("special_service_code").asText("NONE"));
                    r.setBaggageOffloaded(c.path("baggage_offloaded").asBoolean(false));
                    r.setCheckinChannel(textOrNull(c.path("checkin_channel")));
                    r.setCheckedInBy(textOrNull(c.path("checked_in_by")));
                    r.setCheckedInAt(parseDateTime(c.path("checked_in_at")));
                    r.setBoardedAt(parseDateTime(c.path("boarded_at")));
                    r.setCreatedAt(now);
                    r.setUpdatedAt(now);
                    newlyAdded.add(r);
                    if (r.getFlightId() != null && "ACTIVE".equals(r.getTicketStatus()) && r.getSeatNumber() != null) {
                        flightsNeedingSeats.add(r.getFlightId());
                    }
                }
                if (!newlyAdded.isEmpty()) {
                    checkInRepository.saveAll(newlyAdded);
                    addedCheckins = newlyAdded.size();
                    syncSeededSeats(flightsNeedingSeats, newlyAdded);
                }
            }
            if (addedFlights > 0 || addedCheckins > 0) {
                log.info("Đã nạp từ domestic_dataset.json: +{} chuyến bay, +{} hồ sơ Check-in DCS",
                        addedFlights, addedCheckins);
            }
        } catch (Exception e) {
            log.warn("Lỗi đọc seed/domestic_dataset.json: {}", e.getMessage());
        }
        return addedFlights;
    }

    private void syncSeededSeats(Set<String> flightIds, List<CheckInRecord> checkins) {
        LocalDateTime now = LocalDateTime.now();
        for (String fid : flightIds) {
            FlightRecord fl = repository.findByFlightId(fid).orElse(null);
            if (fl == null) continue;
            List<AirlineSeatRecord> seats = seatRepository.findByFlightId(fid);
            if (seats.size() < 60) {
                Set<String> existing = new HashSet<>();
                seats.forEach(s -> existing.add(s.getSeatNumber()));
                List<AirlineSeatRecord> toCreate = new ArrayList<>();
                for (int row = 1; row <= 10; row++) {
                    String cls = row <= 2 ? "BUSINESS" : "ECONOMY";
                    for (String col : SEAT_COLS) {
                        String num = row + col;
                        if (!existing.contains(num)) {
                            toCreate.add(new AirlineSeatRecord(fid, fl.getFlightNumber(), fl.getFlightDate(), num, cls, "AVAILABLE"));
                        }
                    }
                }
                if (!toCreate.isEmpty()) {
                    seatRepository.saveAll(toCreate);
                }
            }
        }
        for (CheckInRecord r : checkins) {
            if (!"ACTIVE".equals(r.getTicketStatus()) || r.getFlightId() == null || r.getSeatNumber() == null) continue;
            seatRepository.findByFlightIdAndSeatNumber(r.getFlightId(), r.getSeatNumber().toUpperCase())
                    .ifPresent(seat -> {
                        if (!"BOOKED".equals(seat.getStatus())) {
                            seat.setStatus("BOOKED");
                            seat.setUpdatedAt(now);
                            seatRepository.save(seat);
                        }
                    });
        }
    }

    private int seedGeneratedRange(LocalDate start, LocalDate end) {
        LocalDateTime now = LocalDateTime.now();
        int added = 0;
        for (LocalDate day = start; !day.isAfter(end); day = day.plusDays(1)) {
            List<FlightRecord> batch = new ArrayList<>();
            for (FlightData f : generator.baseFlightsOn(day)) {
                if (repository.findByFlightId(f.flightId()).isPresent()) continue;
                if (f.flightNumber().startsWith("VV9")
                        && repository.existsByFlightNumberAndDepartureTimeAfter(f.flightNumber(), now)) {
                    continue;
                }
                batch.add(FlightRecord.from(f, day, "SEED"));
            }
            if (!batch.isEmpty()) {
                repository.saveAll(batch);
                added += batch.size();
            }
        }
        return added;
    }

    private static String textOrNull(JsonNode n) {
        if (n == null || n.isMissingNode() || n.isNull()) return null;
        String s = n.asText();
        return s.isBlank() ? null : s;
    }

    private static LocalDateTime parseDateTime(JsonNode n) {
        String s = textOrNull(n);
        if (s == null) return null;
        return LocalDateTime.parse(s.replace(" ", "T"));
    }

    private LocalDate parseEndDate(String raw, LocalDate fallback) {
        if (raw == null || raw.isBlank()) return fallback;
        try {
            return LocalDate.parse(raw.trim());
        } catch (RuntimeException e) {
            return fallback;
        }
    }
}
