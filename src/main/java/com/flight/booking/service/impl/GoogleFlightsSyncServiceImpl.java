package com.flight.booking.service.impl;

import com.flight.booking.dto.GoogleFlightResponseDTO;
import com.flight.booking.entity.*;
import com.flight.booking.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
public class GoogleFlightsSyncServiceImpl {

    private final FlightRepository flightRepository;
    private final AirportRepository airportRepository;
    private final AirlineRepository airlineRepository;
    private final AirplaneRepository airplaneRepository;
    private final FlightSeatClassRepository seatClassRepository;

    @Value("${serpapi.api.key}")
    private String apiKey;

    @Value("${serpapi.flight.endpoint}")
    private String endpoint;

    public GoogleFlightsSyncServiceImpl(FlightRepository flightRepository,
                                        AirportRepository airportRepository,
                                        AirlineRepository airlineRepository,
                                        AirplaneRepository airplaneRepository,
                                        FlightSeatClassRepository seatClassRepository) {
        this.flightRepository = flightRepository;
        this.airportRepository = airportRepository;
        this.airlineRepository = airlineRepository;
        this.airplaneRepository = airplaneRepository;
        this.seatClassRepository = seatClassRepository;
    }

    public int syncFlights(String departureId, String arrivalId, String date) {
        try {
            String url = String.format("%s&departure_id=%s&arrival_id=%s&outbound_date=%s&type=2&currency=VND&hl=vi&api_key=%s",
                    endpoint, departureId, arrivalId, date, apiKey);

            RestTemplate restTemplate = new RestTemplate();
            GoogleFlightResponseDTO response = restTemplate.getForObject(url, GoogleFlightResponseDTO.class);

            if (response == null) {
                System.out.println("Response is null");
                return 0;
            }
            if (response.getError() != null) {
                System.out.println("SerpApi Error: " + response.getError());
                return -1;
            }
            if (response.getBest_flights() == null && response.getOther_flights() == null) {
                System.out.println("No flights found in response");
                return 0;
            }

            int count = 0;
            if (response.getBest_flights() != null) {
                count += processFlightResults(response.getBest_flights());
            }
            if (response.getOther_flights() != null) {
                count += processFlightResults(response.getOther_flights());
            }

            return count;
        } catch (Exception e) {
            e.printStackTrace();
            return -1;
        }
    }

    private int processFlightResults(java.util.List<GoogleFlightResponseDTO.FlightResult> results) {
        int count = 0;
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

        for (GoogleFlightResponseDTO.FlightResult result : results) {
            if (result.getFlights() == null || result.getFlights().isEmpty()) continue;

            GoogleFlightResponseDTO.FlightLeg leg = result.getFlights().get(0);

            // 1. Đảm bảo Sân bay đi/đến tồn tại
            Airport depAirport = airportRepository.findByCode(leg.getDeparture_airport().getId())
                    .orElseGet(() -> {
                        Airport a = new Airport();
                        a.setCode(leg.getDeparture_airport().getId());
                        a.setName(leg.getDeparture_airport().getName());
                        a.setCity(leg.getDeparture_airport().getName());
                        a.setCountry("Việt Nam");
                        a.setStatus("ACTIVE");
                        return airportRepository.save(a);
                    });

            Airport arrAirport = airportRepository.findByCode(leg.getArrival_airport().getId())
                    .orElseGet(() -> {
                        Airport a = new Airport();
                        a.setCode(leg.getArrival_airport().getId());
                        a.setName(leg.getArrival_airport().getName());
                        a.setCity(leg.getArrival_airport().getName());
                        a.setCountry("Việt Nam");
                        a.setStatus("ACTIVE");
                        return airportRepository.save(a);
                    });

            // 2. Đảm bảo Hãng hàng không tồn tại
            String airlineName = leg.getAirline() != null ? leg.getAirline() : "Unknown Airline";
            String airlineCode = leg.getFlight_number() != null && leg.getFlight_number().length() >= 2 ? leg.getFlight_number().substring(0, 2) : "XX";

            Airline airline = airlineRepository.findByCode(airlineCode)
                    .orElseGet(() -> {
                        Airline al = new Airline();
                        al.setCode(airlineCode);
                        al.setName(airlineName);
                        al.setStatus("ACTIVE");
                        return airlineRepository.save(al);
                    });

            // 3. Đảm bảo có ít nhất một Tàu bay để gán vào chuyến bay (cần cho quan hệ @ManyToOne)
            // Lấy tàu bay đầu tiên của hãng, nếu chưa có thì tạo tạm
            Airplane airplane = airplaneRepository.findByAirlineId(airline.getId()).stream().findFirst()
                    .orElseGet(() -> {
                        Airplane ap = new Airplane();
                        ap.setCode(airlineCode + "-TMP");
                        ap.setModel("Default Model");
                        ap.setTotalSeats(180);
                        ap.setAirline(airline);
                        ap.setStatus("ACTIVE");
                        return airplaneRepository.save(ap);
                    });

            // 4. Tạo hoặc cập nhật Chuyến bay
            String flightNumber = leg.getFlight_number() != null ? leg.getFlight_number() : "VN100";

            Flight flight = flightRepository.findByFlightNumber(flightNumber).orElse(new Flight());
            flight.setFlightNumber(flightNumber);
            flight.setAirline(airline);
            flight.setDepartureAirport(depAirport);
            flight.setArrivalAirport(arrAirport);
            flight.setAirplane(airplane); // Thêm airplane vào đây


            try {
                flight.setDepartureTime(LocalDateTime.parse(leg.getDeparture_airport().getTime(), formatter));
                flight.setArrivalTime(LocalDateTime.parse(leg.getArrival_airport().getTime(), formatter));
            } catch (Exception e) {
                flight.setDepartureTime(LocalDateTime.now().plusDays(1));
                flight.setArrivalTime(LocalDateTime.now().plusDays(1).plusHours(2));
            }

            BigDecimal basePrice = BigDecimal.valueOf(result.getPrice() > 0 ? result.getPrice() : 1500000);
            flight.setBasePrice(basePrice.doubleValue());
            flight.setStatus("Scheduled");

            Flight savedFlight = flightRepository.save(flight);

            // 4. Sinh hạng ghế phổ thông/thương gia tự động nếu chưa có
            if (seatClassRepository.findByFlightId(savedFlight.getId()).isEmpty()) {
                FlightSeatClass eco = new FlightSeatClass(savedFlight, "ECONOMY", basePrice.doubleValue(), 120, 120);
                seatClassRepository.save(eco);

                FlightSeatClass biz = new FlightSeatClass(savedFlight, "BUSINESS", basePrice.doubleValue() * 2.2, 20, 20);
                seatClassRepository.save(biz);
            }

            count++;
        }
        return count;
    }
}
