package com.example.airlineapi.dto;

import java.time.LocalDateTime;

// Body của PUT /v1/admin/flights/{flightNumber}?date=YYYY-MM-DD
public class UpdateFlightRequest {
    private LocalDateTime departureTime;
    private LocalDateTime arrivalTime;
    private Long baseFare;
    private String aircraftCode;
    private String aircraftType;
    private Integer legSequence;
    private String gate;

    public LocalDateTime getDepartureTime() { return departureTime; }
    public void setDepartureTime(LocalDateTime departureTime) { this.departureTime = departureTime; }

    public LocalDateTime getArrivalTime() { return arrivalTime; }
    public void setArrivalTime(LocalDateTime arrivalTime) { this.arrivalTime = arrivalTime; }

    public Long getBaseFare() { return baseFare; }
    public void setBaseFare(Long baseFare) { this.baseFare = baseFare; }

    public String getAircraftCode() { return aircraftCode; }
    public void setAircraftCode(String aircraftCode) { this.aircraftCode = aircraftCode; }

    public String getAircraftType() { return aircraftType; }
    public void setAircraftType(String aircraftType) { this.aircraftType = aircraftType; }

    public Integer getLegSequence() { return legSequence; }
    public void setLegSequence(Integer legSequence) { this.legSequence = legSequence; }

    public String getGate() { return gate; }
    public void setGate(String gate) { this.gate = gate; }
}
