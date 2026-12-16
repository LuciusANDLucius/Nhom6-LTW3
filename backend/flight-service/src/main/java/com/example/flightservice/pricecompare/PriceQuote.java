package com.example.flightservice.pricecompare;

import java.io.Serializable;
import java.time.LocalDateTime;

// Một mức giá tham khảo trên thị trường (của hãng thật), KHÔNG phải chuyến bay trong hệ thống
public class PriceQuote implements Serializable {
    private static final long serialVersionUID = 1L;

    private final String airline;
    private final String flightNumber;
    private final LocalDateTime departureTime;
    private final LocalDateTime arrivalTime;
    private final long price;   // VND

    public PriceQuote(String airline, String flightNumber, LocalDateTime departureTime,
                      LocalDateTime arrivalTime, long price) {
        this.airline = airline;
        this.flightNumber = flightNumber;
        this.departureTime = departureTime;
        this.arrivalTime = arrivalTime;
        this.price = price;
    }

    public String getAirline() { return airline; }
    public String getFlightNumber() { return flightNumber; }
    public LocalDateTime getDepartureTime() { return departureTime; }
    public LocalDateTime getArrivalTime() { return arrivalTime; }
    public long getPrice() { return price; }
}
