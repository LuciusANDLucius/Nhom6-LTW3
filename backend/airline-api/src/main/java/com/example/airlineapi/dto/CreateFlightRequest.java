package com.example.airlineapi.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

// Body của POST /v1/admin/flights
public class CreateFlightRequest {
    private String flightNumber;
    private String airline;
    private LocalDate date;           // tùy chọn: nếu bỏ trống thì lấy theo ngày của departureTime
    private String from;
    private String to;
    private LocalDateTime departureTime;
    private LocalDateTime arrivalTime;
    private Long baseFare;
    private String aircraftCode;      // tùy chọn: mã máy bay khai thác (VD: VN-A601)
    private String aircraftType;      // tùy chọn: loại máy bay (VD: Airbus A321neo)
    private Integer legSequence;      // tùy chọn: thứ tự chặng trong ngày của máy bay
    private String gate;              // tùy chọn: cổng khởi hành (VD: G04)
    private String publishStatus;     // tùy chọn: DRAFT | PUBLISHED (mặc định PUBLISHED)

    public String getFlightNumber() { return flightNumber; }
    public void setFlightNumber(String flightNumber) { this.flightNumber = flightNumber; }

    public String getAirline() { return airline; }
    public void setAirline(String airline) { this.airline = airline; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public String getFrom() { return from; }
    public void setFrom(String from) { this.from = from; }

    public String getTo() { return to; }
    public void setTo(String to) { this.to = to; }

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

    public String getPublishStatus() { return publishStatus; }
    public void setPublishStatus(String publishStatus) { this.publishStatus = publishStatus; }
}
