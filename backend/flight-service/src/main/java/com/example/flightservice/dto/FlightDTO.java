package com.example.flightservice.dto;

import com.example.flightservice.model.Flight;
import com.example.flightservice.model.PricingPolicy;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

// Chuyến bay trả ra ngoài: có mã sân bay, ghế trống, giá bán do sàn quyết định + phí + thuế ước tính và tiến trình bay từ hãng
public class FlightDTO implements Serializable {   // Serializable để lưu vào cache Redis
    private static final long serialVersionUID = 3L;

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
    private BigDecimal price;                 // Giá vé do sàn quyết định (chưa gồm phí & thuế)
    private BigDecimal airlineBaseFare;       // Giá gốc do hãng cung cấp
    private BigDecimal platformPrice;         // Giá sàn đặt tay riêng (null nếu dùng % chung)
    private BigDecimal estimatedFee;          // Tổng phí sàn + sân bay + quản trị (1 khách)
    private BigDecimal estimatedTax;          // Thuế VAT ước tính (1 khách hạng Eco)
    private BigDecimal estimatedTotalPrice;   // Tổng giá vé + phí + thuế (1 khách hạng Eco)
    private String status;
    private String statusReason;
    private int availableSeats;
    private int availableBusinessSeats;       // ghế trống hạng thương gia (hàng 1-2)
    private int availableEconomySeats;        // ghế trống hạng phổ thông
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
                               int availableBusinessSeats, int availableEconomySeats,
                               PricingPolicy policy) {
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
        dto.airlineBaseFare = f.getAirlineBaseFare() != null ? f.getAirlineBaseFare() : f.getPrice();
        dto.platformPrice = f.getPlatformPrice();
        if (policy != null && f.getPrice() != null) {
            long fee = policy.perPassengerTotalFees();
            long tax = policy.estimateTaxForSingleEco(f.getPrice());
            dto.estimatedFee = BigDecimal.valueOf(fee);
            dto.estimatedTax = BigDecimal.valueOf(tax);
            dto.estimatedTotalPrice = f.getPrice().add(dto.estimatedFee).add(dto.estimatedTax);
        }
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
    public BigDecimal getAirlineBaseFare() { return airlineBaseFare; }
    public BigDecimal getPlatformPrice() { return platformPrice; }
    public BigDecimal getEstimatedFee() { return estimatedFee; }
    public BigDecimal getEstimatedTax() { return estimatedTax; }
    public BigDecimal getEstimatedTotalPrice() { return estimatedTotalPrice; }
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
