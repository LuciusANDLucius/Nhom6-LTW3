package com.example.airlineapi.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

/**
 * Hồ sơ vé và trạng thái làm thủ tục check-in (DCS) thuộc hệ thống HÃNG BAY (bảng airline_checkins trong airline_db).
 * Đồng bộ bất đồng bộ từ booking-service qua RabbitMQ khi khách thanh toán / đổi vé / hủy vé.
 */
@Entity
@Table(name = "airline_checkins")
public class CheckInRecord {
    public static final Set<String> VALID_SSR = Set.of(
            "NONE", "WCHR", "WCHS", "WCHC", "BLND", "DEAF",
            "EXST", "PREG", "MEDA", "UMNR", "YPTA", "PETC", "SKYM"
    );

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_code", nullable = false, length = 16)
    private String bookingCode;

    @Column(name = "passenger_name", nullable = false, length = 100)
    private String passengerName;

    @Column(name = "id_number", nullable = false, length = 20)
    private String idNumber;

    @Column(name = "flight_id", length = 30)
    private String flightId;

    @Column(name = "flight_number", nullable = false, length = 10)
    private String flightNumber;

    @Column(name = "flight_date", nullable = false)
    private LocalDate flightDate;

    @Column(name = "departure_airport", nullable = false, length = 3)
    private String departureAirport;

    @Column(name = "arrival_airport", nullable = false, length = 3)
    private String arrivalAirport;

    @Column(name = "departure_time", nullable = false)
    private LocalDateTime departureTime;

    @Column(name = "seat_number", nullable = true, length = 10)
    private String seatNumber; // NULL nếu khách không chọn ghế khi đặt vé (sẽ chọn lúc Check-in)

    @Column(name = "fare_class", length = 20)
    private String fareClass;

    @Column(name = "ticket_status", nullable = false, length = 20)
    private String ticketStatus = "ACTIVE";   // ACTIVE | CANCELLED

    @Column(name = "checkin_status", nullable = false, length = 20)
    private String checkinStatus = "NOT_CHECKED_IN";   // NOT_CHECKED_IN | CHECKED_IN | BOARDED

    @Column(name = "boarding_pass_code", length = 40)
    private String boardingPassCode;

    @Column(name = "sequence_number")
    private Integer sequenceNumber;

    @Column(name = "gate", length = 10)
    private String gate;

    @Column(name = "boarding_time")
    private LocalDateTime boardingTime;

    @Column(name = "checked_baggage_count", nullable = false)
    private int checkedBaggageCount = 0;

    @Column(name = "checked_baggage_weight_kg")
    private Double checkedBaggageWeightKg = 0.0;

    @Column(name = "baggage_allowance_kg")
    private Integer baggageAllowanceKg = 0;

    @Column(name = "excess_baggage_fee")
    private Long excessBaggageFee = 0L;

    @Column(name = "bag_tag_code", length = 40)
    private String bagTagCode;

    @Column(name = "special_service_code", length = 20)
    private String specialServiceCode = "NONE";

    @Column(name = "special_service_note", length = 255)
    private String specialServiceNote;

    @Column(name = "extra_seat_count")
    private Integer extraSeatCount = 0;

    @Column(name = "pet_count")
    private Integer petCount = 0;

    @Column(name = "baggage_offloaded")
    private Boolean baggageOffloaded = false;

    @Column(name = "checkin_channel", length = 20)
    private String checkinChannel;   // ONLINE | COUNTER

    @Column(name = "checked_in_by", length = 100)
    private String checkedInBy;

    @Column(name = "checked_in_at")
    private LocalDateTime checkedInAt;

    @Column(name = "boarded_at")
    private LocalDateTime boardedAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "passenger_type", length = 10)
    private String passengerType;    // ADULT | CHILD | INFANT, null = hồ sơ cũ (người lớn)

    @Column(name = "guardian_name", length = 100)
    private String guardianName;     // chỉ em bé: người lớn đi kèm

    @Column(name = "purchased_baggage_kg")
    private Integer purchasedBaggageKg;   // gói hành lý khách mua khi đặt vé

    public CheckInRecord() {}

    public int getPurchasedBaggageKg() { return purchasedBaggageKg == null ? 0 : purchasedBaggageKg; }
    public void setPurchasedBaggageKg(Integer purchasedBaggageKg) { this.purchasedBaggageKg = purchasedBaggageKg; }

    public String getPassengerType() { return passengerType == null ? "ADULT" : passengerType; }
    public void setPassengerType(String passengerType) { this.passengerType = passengerType; }
    public String getGuardianName() { return guardianName; }
    public void setGuardianName(String guardianName) { this.guardianName = guardianName; }

    // Em bé ngồi trong lòng người lớn: không chiếm ghế (trừ khi mua ghế riêng EXST)
    public boolean occupiesSeat() {
        return !"INFANT".equalsIgnoreCase(passengerType)
                || getExtraSeatCount() > 0
                || "EXST".equalsIgnoreCase(specialServiceCode);
    }

    public Long getId() { return id; }

    public String getBookingCode() { return bookingCode; }
    public void setBookingCode(String bookingCode) { this.bookingCode = bookingCode; }

    public String getPassengerName() { return passengerName; }
    public void setPassengerName(String passengerName) { this.passengerName = passengerName; }

    public String getIdNumber() { return idNumber; }
    public void setIdNumber(String idNumber) { this.idNumber = idNumber; }

    public String getFlightId() { return flightId; }
    public void setFlightId(String flightId) { this.flightId = flightId; }

    public String getFlightNumber() { return flightNumber; }
    public void setFlightNumber(String flightNumber) { this.flightNumber = flightNumber; }

    public LocalDate getFlightDate() { return flightDate; }
    public void setFlightDate(LocalDate flightDate) { this.flightDate = flightDate; }

    public String getDepartureAirport() { return departureAirport; }
    public void setDepartureAirport(String departureAirport) { this.departureAirport = departureAirport; }

    public String getArrivalAirport() { return arrivalAirport; }
    public void setArrivalAirport(String arrivalAirport) { this.arrivalAirport = arrivalAirport; }

    public LocalDateTime getDepartureTime() { return departureTime; }
    public void setDepartureTime(LocalDateTime departureTime) { this.departureTime = departureTime; }

    public String getSeatNumber() { return seatNumber; }
    public void setSeatNumber(String seatNumber) { this.seatNumber = seatNumber; }

    public String getFareClass() { return fareClass; }
    public void setFareClass(String fareClass) { this.fareClass = fareClass; }

    public String getTicketStatus() { return ticketStatus; }
    public void setTicketStatus(String ticketStatus) { this.ticketStatus = ticketStatus; }

    public String getCheckinStatus() { return checkinStatus; }
    public void setCheckinStatus(String checkinStatus) { this.checkinStatus = checkinStatus; }

    public String getBoardingPassCode() { return boardingPassCode; }
    public void setBoardingPassCode(String boardingPassCode) { this.boardingPassCode = boardingPassCode; }

    public Integer getSequenceNumber() { return sequenceNumber; }
    public void setSequenceNumber(Integer sequenceNumber) { this.sequenceNumber = sequenceNumber; }

    public String getGate() { return gate; }
    public void setGate(String gate) { this.gate = gate; }

    public LocalDateTime getBoardingTime() { return boardingTime; }
    public void setBoardingTime(LocalDateTime boardingTime) { this.boardingTime = boardingTime; }

    public int getCheckedBaggageCount() { return checkedBaggageCount; }
    public void setCheckedBaggageCount(int checkedBaggageCount) { this.checkedBaggageCount = checkedBaggageCount; }

    public double getCheckedBaggageWeightKg() {
        return checkedBaggageWeightKg == null ? 0.0 : checkedBaggageWeightKg;
    }
    public void setCheckedBaggageWeightKg(Double checkedBaggageWeightKg) {
        this.checkedBaggageWeightKg = checkedBaggageWeightKg == null ? 0.0 : Math.max(0.0, checkedBaggageWeightKg);
    }

    public int getBaggageAllowanceKg() {
        return baggageAllowanceKg == null ? 0 : baggageAllowanceKg;
    }
    public void setBaggageAllowanceKg(Integer baggageAllowanceKg) {
        this.baggageAllowanceKg = baggageAllowanceKg == null ? 0 : Math.max(0, baggageAllowanceKg);
    }

    public long getExcessBaggageFee() {
        return excessBaggageFee == null ? 0L : excessBaggageFee;
    }
    public void setExcessBaggageFee(Long excessBaggageFee) {
        this.excessBaggageFee = excessBaggageFee == null ? 0L : Math.max(0L, excessBaggageFee);
    }

    public String getBagTagCode() { return bagTagCode; }
    public void setBagTagCode(String bagTagCode) { this.bagTagCode = bagTagCode; }

    public String getSpecialServiceCode() {
        return (specialServiceCode == null || specialServiceCode.isBlank()) ? "NONE" : specialServiceCode;
    }
    public void setSpecialServiceCode(String specialServiceCode) {
        this.specialServiceCode = specialServiceCode;
    }

    public String getSpecialServiceNote() { return specialServiceNote; }
    public void setSpecialServiceNote(String specialServiceNote) { this.specialServiceNote = specialServiceNote; }

    public int getExtraSeatCount() { return extraSeatCount == null ? 0 : Math.max(0, extraSeatCount); }
    public void setExtraSeatCount(Integer extraSeatCount) { this.extraSeatCount = extraSeatCount; }

    public int getPetCount() { return petCount == null ? 0 : Math.max(0, petCount); }
    public void setPetCount(Integer petCount) { this.petCount = petCount; }

    public boolean isBaggageOffloaded() { return Boolean.TRUE.equals(baggageOffloaded); }
    public void setBaggageOffloaded(Boolean baggageOffloaded) {
        this.baggageOffloaded = Boolean.TRUE.equals(baggageOffloaded);
    }

    public String getCheckinChannel() { return checkinChannel; }
    public void setCheckinChannel(String checkinChannel) { this.checkinChannel = checkinChannel; }

    public String getCheckedInBy() { return checkedInBy; }
    public void setCheckedInBy(String checkedInBy) { this.checkedInBy = checkedInBy; }

    public LocalDateTime getCheckedInAt() { return checkedInAt; }
    public void setCheckedInAt(LocalDateTime checkedInAt) { this.checkedInAt = checkedInAt; }

    public LocalDateTime getBoardedAt() { return boardedAt; }
    public void setBoardedAt(LocalDateTime boardedAt) { this.boardedAt = boardedAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
