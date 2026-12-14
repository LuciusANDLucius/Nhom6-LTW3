package com.example.flightservice.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "flights")
public class Flight {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String flightNumber;

    private String airline;

    private Long departureAirportId;

    private Long arrivalAirportId;

    private LocalDateTime departureTime;

    private LocalDateTime arrivalTime;

    // Giá bán chính thức do SÀN quyết định (= platformPrice nếu sàn tự đặt, ngược lại tính từ airlineBaseFare + biên độ sàn)
    private BigDecimal price;

    // Giá gốc đồng bộ từ hãng bay (airline-api)
    @Column(name = "airline_base_fare")
    private BigDecimal airlineBaseFare;

    // Giá bán riêng do admin sàn ấn định cho chuyến này (null = dùng công thức chung của sàn)
    @Column(name = "platform_price")
    private BigDecimal platformPrice;

    private String status;

    @Column(name = "status_reason", length = 255)
    private String statusReason;

    // Nguồn dữ liệu: AIRLINE_API | SCENARIO
    private String source;

    // Mã chuyến do hãng cấp (số hiệu + ngày bay gốc), dùng để cập nhật đúng chuyến khi hãng đổi giờ
    @Column(name = "external_id")
    private String externalId;

    @Column(name = "aircraft_code", length = 20)
    private String aircraftCode;

    @Column(name = "aircraft_type", length = 40)
    private String aircraftType;

    @Column(name = "leg_sequence")
    private Integer legSequence;

    @Column(name = "gate", length = 10)
    private String gate;

    @Column(name = "delay_minutes")
    private Integer delayMinutes = 0;

    @Column(name = "operation_phase", length = 30)
    private String operationPhase = "SCHEDULED";

    @Column(name = "operation_note", length = 255)
    private String operationNote;

    public Flight() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFlightNumber() { return flightNumber; }
    public void setFlightNumber(String flightNumber) { this.flightNumber = flightNumber; }

    public String getAirline() { return airline; }
    public void setAirline(String airline) { this.airline = airline; }

    public Long getDepartureAirportId() { return departureAirportId; }
    public void setDepartureAirportId(Long departureAirportId) { this.departureAirportId = departureAirportId; }

    public Long getArrivalAirportId() { return arrivalAirportId; }
    public void setArrivalAirportId(Long arrivalAirportId) { this.arrivalAirportId = arrivalAirportId; }

    public LocalDateTime getDepartureTime() { return departureTime; }
    public void setDepartureTime(LocalDateTime departureTime) { this.departureTime = departureTime; }

    public LocalDateTime getArrivalTime() { return arrivalTime; }
    public void setArrivalTime(LocalDateTime arrivalTime) { this.arrivalTime = arrivalTime; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public BigDecimal getAirlineBaseFare() { return airlineBaseFare; }
    public void setAirlineBaseFare(BigDecimal airlineBaseFare) { this.airlineBaseFare = airlineBaseFare; }

    public BigDecimal getPlatformPrice() { return platformPrice; }
    public void setPlatformPrice(BigDecimal platformPrice) { this.platformPrice = platformPrice; }

    public String getExternalId() { return externalId; }
    public void setExternalId(String externalId) { this.externalId = externalId; }

    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getStatusReason() { return statusReason; }
    public void setStatusReason(String statusReason) { this.statusReason = statusReason; }

    public String getAircraftCode() { return aircraftCode; }
    public void setAircraftCode(String aircraftCode) { this.aircraftCode = aircraftCode; }

    public String getAircraftType() { return aircraftType; }
    public void setAircraftType(String aircraftType) { this.aircraftType = aircraftType; }

    public Integer getLegSequence() { return legSequence; }
    public void setLegSequence(Integer legSequence) { this.legSequence = legSequence; }

    public String getGate() { return gate; }
    public void setGate(String gate) { this.gate = gate; }

    public int getDelayMinutes() { return delayMinutes == null ? 0 : delayMinutes; }
    public void setDelayMinutes(Integer delayMinutes) { this.delayMinutes = delayMinutes == null ? 0 : Math.max(0, delayMinutes); }

    public String getOperationPhase() { return operationPhase; }
    public void setOperationPhase(String operationPhase) { this.operationPhase = operationPhase; }

    public String getOperationNote() { return operationNote; }
    public void setOperationNote(String operationNote) { this.operationNote = operationNote; }
}
