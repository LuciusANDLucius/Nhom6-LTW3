package com.example.flightservice.dto;

import com.example.flightservice.model.Flight;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

// Chuyến bay trả ra ngoài: có thêm mã sân bay, số ghế còn trống và thông tin khai thác đồng bộ từ hãng
public class FlightDTO implements Serializable {   // Serializable để lưu vào cache Redis
    private static final long serialVersionUID = 2L;

    private Long id;
    private String externalId;
    private String flightNumber;
    private String airline;
    private Long departureAirportId;
    private Long arrivalAirportId;
    private String departureAirportCode;
    private String arrivalAirportCode;
    private LocalDateTime departureTime;
    private LocalDateTime arrivalTime;
    private BigDecimal price;
    private String status;
    private String statusReason;
    private int availableSeats;
    private int availableBusinessSeats;   // ghế trống hạng thương gia (hàng 1-2)
    private int availableEconomySeats;    // ghế trống hạng phổ thông
    private String source;
    private String aircraftCode;
    private String aircraftType;
    private Integer legSequence;
    private String gate;
    private boolean delayed;
    private int delayMinutes;
    private String operationPhase;
    private String operationNote;

    public static FlightDTO of(Flight f, String departureCode, String arrivalCode,
                               int availableBusinessSeats, int availableEconomySeats) {
        FlightDTO dto = new FlightDTO();
        dto.id = f.getId();
        dto.externalId = f.getExternalId();
        dto.flightNumber = f.getFlightNumber();
        dto.airline = f.getAirline();
        dto.departureAirportId = f.getDepartureAirportId();
        dto.arrivalAirportId = f.getArrivalAirportId();
        dto.departureAirportCode = departureCode;
        dto.arrivalAirportCode = arrivalCode;
        dto.departureTime = f.getDepartureTime();
        dto.arrivalTime = f.getArrivalTime();
        dto.price = f.getPrice();
        dto.status = f.getStatus();
        dto.statusReason = f.getStatusReason();
        dto.availableBusinessSeats = availableBusinessSeats;
        dto.availableEconomySeats = availableEconomySeats;
        dto.availableSeats = availableBusinessSeats + availableEconomySeats;
        dto.source = f.getSource();
        dto.aircraftCode = f.getAircraftCode();
        dto.aircraftType = f.getAircraftType();
        dto.legSequence = f.getLegSequence();
        dto.gate = f.getGate();
        dto.delayMinutes = f.getDelayMinutes();
        dto.delayed = "DELAYED".equalsIgnoreCase(f.getStatus()) || f.getDelayMinutes() > 0;
        dto.operationPhase = f.getOperationPhase();
        dto.operationNote = f.getOperationNote();
        return dto;
    }

    public Long getId() { return id; }
    public String getExternalId() { return externalId; }
    public String getFlightNumber() { return flightNumber; }
    public String getAirline() { return airline; }
    public Long getDepartureAirportId() { return departureAirportId; }
    public Long getArrivalAirportId() { return arrivalAirportId; }
    public String getDepartureAirportCode() { return departureAirportCode; }
    public String getArrivalAirportCode() { return arrivalAirportCode; }
    public LocalDateTime getDepartureTime() { return departureTime; }
    public LocalDateTime getArrivalTime() { return arrivalTime; }
    public BigDecimal getPrice() { return price; }
    public String getStatus() { return status; }
    public String getStatusReason() { return statusReason; }
    public int getAvailableSeats() { return availableSeats; }
    public int getAvailableBusinessSeats() { return availableBusinessSeats; }
    public int getAvailableEconomySeats() { return availableEconomySeats; }
    public String getSource() { return source; }
    public String getAircraftCode() { return aircraftCode; }
    public String getAircraftType() { return aircraftType; }
    public Integer getLegSequence() { return legSequence; }
    public String getGate() { return gate; }
    public boolean isDelayed() { return delayed; }
    public int getDelayMinutes() { return delayMinutes; }
    public String getOperationPhase() { return operationPhase; }
    public String getOperationNote() { return operationNote; }
}
