package com.flight.booking.dto;

import lombok.Data;
import java.util.List;

@Data
public class GoogleFlightResponseDTO {
    private List<FlightResult> best_flights;
    private List<FlightResult> other_flights;
    private String error;

    @Data
    public static class FlightResult {
        private List<FlightLeg> flights;
        private int price;
        private String type;
    }

    @Data
    public static class FlightLeg {
        private AirportInfo departure_airport;
        private AirportInfo arrival_airport;
        private String duration;
        private String airplane;
        private String flight_number;
        private String airline;        // SerpApi returns plain string like "Vietjet"
        private String airline_logo;   // SerpApi returns logo URL string
    }

    @Data
    public static class AirportInfo {
        private String name;
        private String id; // IATA code like SGN, HAN
        private String time; // "2026-12-01 08:00"
    }
}
