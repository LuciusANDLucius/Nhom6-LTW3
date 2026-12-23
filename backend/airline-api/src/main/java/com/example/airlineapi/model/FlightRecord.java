package com.example.airlineapi.model;

import com.example.airlineapi.dto.FlightData;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

// Một chuyến bay của hãng (bảng flights trong airline_db)
@Entity
@Table(name = "flights")
public class FlightRecord {
    public static final String PUBLISH_DRAFT = "DRAFT";
    public static final String PUBLISH_PUBLISHED = "PUBLISHED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "flight_id", nullable = false, unique = true, length = 30)
    private String flightId;

    @Column(name = "flight_number", nullable = false, length = 10)
    private String flightNumber;

    @Column(nullable = false, length = 50)
    private String airline;

    @Column(name = "flight_date", nullable = false)
    private LocalDate flightDate;

    @Column(name = "departure_airport", nullable = false, length = 3)
    private String departureAirport;

    @Column(name = "arrival_airport", nullable = false, length = 3)
    private String arrivalAirport;

    @Column(name = "departure_time", nullable = false)
    private LocalDateTime departureTime;

    @Column(name = "arrival_time", nullable = false)
    private LocalDateTime arrivalTime;

    @Column(name = "original_departure_time", nullable = false)
    private LocalDateTime originalDepartureTime;

    @Column(name = "base_fare", nullable = false)
    private long baseFare;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "status_reason", length = 255)
    private String statusReason;

    @Column(name = "delay_code", length = 20)
    private String delayCode;   // WEATHER | TECHNICAL | ATC | ROTATIONAL | OPERATIONAL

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
    private String operationPhase = OperationPhase.SCHEDULED.name();

    @Column(name = "operation_note", length = 255)
    private String operationNote;

    @Column(name = "operation_updated_at")
    private LocalDateTime operationUpdatedAt;

    @Column(name = "operation_manual")
    private Boolean operationManual = false;

    @Column(name = "actual_departure_time")
    private LocalDateTime actualDepartureTime;   // ATD

    @Column(name = "actual_arrival_time")
    private LocalDateTime actualArrivalTime;     // ATA

    @Column(name = "publish_status", length = 20)
    private String publishStatus = PUBLISH_PUBLISHED;   // DRAFT | PUBLISHED

    // updatable = false: chỉ câu UPDATE trong FlightRepository được đổi, lưu cả thực thể không ghi đè bộ đếm
    @Column(name = "checkin_sequence", updatable = false)
    private Integer checkinSequence;

    @Column(name = "flight_closed")
    private Boolean flightClosed = false;

    @Column(name = "flight_closed_at")
    private LocalDateTime flightClosedAt;

    @Column(name = "flight_closed_by", length = 100)
    private String flightClosedBy;

    @Column(nullable = false, length = 20)
    private String source;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public static FlightRecord from(FlightData f, LocalDate flightDate, String source) {
        FlightRecord r = new FlightRecord();
        r.flightId = f.flightId();
        r.flightNumber = f.flightNumber();
        r.airline = f.airline();
        r.flightDate = flightDate;
        r.departureAirport = f.from();
        r.arrivalAirport = f.to();
        r.departureTime = f.departureTime();
        r.arrivalTime = f.arrivalTime();
        r.originalDepartureTime = f.delayMinutes() > 0
                ? f.departureTime().minusMinutes(f.delayMinutes())
                : f.departureTime();
        r.baseFare = f.baseFare();
        r.status = f.status();
        r.statusReason = f.statusReason();
        r.delayCode = f.delayCode();
        r.aircraftCode = f.aircraftCode();
        r.aircraftType = f.aircraftType();
        r.legSequence = f.legSequence();
        r.gate = f.gate();
        r.delayMinutes = Math.max(0, f.delayMinutes());
        r.operationPhase = f.operationPhase() != null
                ? f.operationPhase()
                : ("CANCELLED".equals(f.status()) ? OperationPhase.CANCELLED.name() : OperationPhase.SCHEDULED.name());
        r.operationNote = f.operationNote();
        r.operationManual = false;
        r.actualDepartureTime = f.actualDepartureTime();
        r.actualArrivalTime = f.actualArrivalTime();
        r.publishStatus = (f.publishStatus() == null || f.publishStatus().isBlank())
                ? PUBLISH_PUBLISHED
                : f.publishStatus().trim().toUpperCase();
        r.flightClosed = f.flightClosed();
        r.source = source;
        r.createdAt = LocalDateTime.now();
        r.updatedAt = r.createdAt;
        r.operationUpdatedAt = r.createdAt;
        return r;
    }

    /** Tạo bản ghi chuyến bay từ bộ dữ liệu chuẩn (giữ đủ STD, ETD/ATD, STA/ATA, trạng thái chốt chuyến). */
    public static FlightRecord fromSeed(String flightId, String flightNumber, String airline, LocalDate flightDate,
                                        String depAirport, String arrAirport,
                                        LocalDateTime originalDep, LocalDateTime depTime, LocalDateTime arrTime,
                                        LocalDateTime actualDep, LocalDateTime actualArr,
                                        long baseFare, String status, String statusReason, String delayCode,
                                        String aircraftCode, String aircraftType, Integer legSequence, String gate,
                                        int delayMinutes, String operationPhase, String operationNote,
                                        boolean operationManual, String publishStatus,
                                        boolean flightClosed, LocalDateTime flightClosedAt, String flightClosedBy) {
        FlightRecord r = new FlightRecord();
        r.flightId = flightId;
        r.flightNumber = flightNumber;
        r.airline = airline != null ? airline : "Vi Vu Air";
        r.flightDate = flightDate;
        r.departureAirport = depAirport;
        r.arrivalAirport = arrAirport;
        r.originalDepartureTime = originalDep != null ? originalDep : depTime;
        r.departureTime = depTime;
        r.arrivalTime = arrTime;
        r.actualDepartureTime = actualDep;
        r.actualArrivalTime = actualArr;
        r.baseFare = baseFare;
        r.status = status != null ? status : "SCHEDULED";
        r.statusReason = statusReason;
        r.delayCode = delayCode;
        r.aircraftCode = aircraftCode;
        r.aircraftType = aircraftType;
        r.legSequence = legSequence;
        r.gate = gate;
        r.delayMinutes = Math.max(0, delayMinutes);
        r.operationPhase = (operationPhase != null && !operationPhase.isBlank()) ? operationPhase : OperationPhase.SCHEDULED.name();
        r.operationNote = operationNote;
        r.operationManual = operationManual;
        r.publishStatus = (publishStatus == null || publishStatus.isBlank()) ? PUBLISH_PUBLISHED : publishStatus;
        r.flightClosed = flightClosed;
        r.flightClosedAt = flightClosedAt;
        r.flightClosedBy = flightClosedBy;
        r.source = "SEED";
        r.createdAt = LocalDateTime.now();
        r.updatedAt = r.createdAt;
        r.operationUpdatedAt = r.createdAt;
        return r;
    }

    public FlightData toData() {
        int delay = computeDelayMinutes();
        boolean isDelayed = "DELAYED".equalsIgnoreCase(status) || delay > 0;
        String effectivePhase = resolveOperationPhase();
        OperationPhase phaseEnum;
        try {
            phaseEnum = OperationPhase.valueOf(effectivePhase);
        } catch (IllegalArgumentException e) {
            phaseEnum = OperationPhase.SCHEDULED;
        }
        List<String> nextPhases = phaseEnum.nextAllowedPhases().stream().map(Enum::name).toList();
        String effectivePublish = (publishStatus == null || publishStatus.isBlank()) ? PUBLISH_PUBLISHED : publishStatus;
        return new FlightData(
                flightId, flightNumber, airline, departureAirport, arrivalAirport,
                departureTime, arrivalTime, baseFare, status, statusReason,
                aircraftCode, aircraftType, legSequence, gate,
                isDelayed, delay,
                effectivePhase, OperationPhase.labelOf(effectivePhase),
                operationNote, operationUpdatedAt,
                effectivePublish, delayCode, actualDepartureTime, actualArrivalTime,
                Boolean.TRUE.equals(flightClosed), nextPhases);
    }

    public int computeDelayMinutes() {
        if (delayMinutes != null && delayMinutes > 0) {
            return delayMinutes;
        }
        if (originalDepartureTime != null && departureTime != null && departureTime.isAfter(originalDepartureTime)) {
            return (int) Duration.between(originalDepartureTime, departureTime).toMinutes();
        }
        return 0;
    }

    public String resolveOperationPhase() {
        if ("CANCELLED".equalsIgnoreCase(status)) {
            return OperationPhase.CANCELLED.name();
        }
        if (Boolean.TRUE.equals(operationManual) && operationPhase != null && !operationPhase.isBlank()) {
            return operationPhase;
        }
        return OperationPhase.estimate(status, departureTime, arrivalTime, LocalDateTime.now()).name();
    }

    public boolean isDraft() {
        return PUBLISH_DRAFT.equalsIgnoreCase(publishStatus);
    }

    public Long getId() { return id; }

    public String getFlightId() { return flightId; }

    public String getFlightNumber() { return flightNumber; }

    public String getAirline() { return airline; }

    public LocalDate getFlightDate() { return flightDate; }

    public String getDepartureAirport() { return departureAirport; }

    public String getArrivalAirport() { return arrivalAirport; }

    public LocalDateTime getDepartureTime() { return departureTime; }
    public void setDepartureTime(LocalDateTime departureTime) { this.departureTime = departureTime; }

    public LocalDateTime getArrivalTime() { return arrivalTime; }
    public void setArrivalTime(LocalDateTime arrivalTime) { this.arrivalTime = arrivalTime; }

    public LocalDateTime getOriginalDepartureTime() { return originalDepartureTime; }
    public void setOriginalDepartureTime(LocalDateTime originalDepartureTime) {
        this.originalDepartureTime = originalDepartureTime;
    }

    public long getBaseFare() { return baseFare; }
    public void setBaseFare(long baseFare) { this.baseFare = baseFare; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getStatusReason() { return statusReason; }
    public void setStatusReason(String statusReason) { this.statusReason = statusReason; }

    public String getDelayCode() { return delayCode; }
    public void setDelayCode(String delayCode) { this.delayCode = delayCode; }

    public String getAircraftCode() { return aircraftCode; }
    public void setAircraftCode(String aircraftCode) { this.aircraftCode = aircraftCode; }

    public String getAircraftType() { return aircraftType; }
    public void setAircraftType(String aircraftType) { this.aircraftType = aircraftType; }

    public Integer getLegSequence() { return legSequence; }
    public void setLegSequence(Integer legSequence) { this.legSequence = legSequence; }

    public String getGate() { return gate; }
    public void setGate(String gate) { this.gate = gate; }

    public int getDelayMinutes() { return delayMinutes == null ? 0 : delayMinutes; }
    public void setDelayMinutes(int delayMinutes) { this.delayMinutes = Math.max(0, delayMinutes); }

    public String getOperationPhase() { return operationPhase; }
    public void setOperationPhase(String operationPhase) { this.operationPhase = operationPhase; }

    public String getOperationNote() { return operationNote; }
    public void setOperationNote(String operationNote) { this.operationNote = operationNote; }

    public LocalDateTime getOperationUpdatedAt() { return operationUpdatedAt; }
    public void setOperationUpdatedAt(LocalDateTime operationUpdatedAt) { this.operationUpdatedAt = operationUpdatedAt; }

    public boolean isOperationManual() { return Boolean.TRUE.equals(operationManual); }
    public void setOperationManual(boolean operationManual) { this.operationManual = operationManual; }

    public LocalDateTime getActualDepartureTime() { return actualDepartureTime; }
    public void setActualDepartureTime(LocalDateTime actualDepartureTime) { this.actualDepartureTime = actualDepartureTime; }

    public LocalDateTime getActualArrivalTime() { return actualArrivalTime; }
    public void setActualArrivalTime(LocalDateTime actualArrivalTime) { this.actualArrivalTime = actualArrivalTime; }

    public String getPublishStatus() {
        return (publishStatus == null || publishStatus.isBlank()) ? PUBLISH_PUBLISHED : publishStatus;
    }
    public void setPublishStatus(String publishStatus) { this.publishStatus = publishStatus; }

    public boolean isFlightClosed() { return Boolean.TRUE.equals(flightClosed); }
    public void setFlightClosed(boolean flightClosed) { this.flightClosed = flightClosed; }

    public LocalDateTime getFlightClosedAt() { return flightClosedAt; }
    public void setFlightClosedAt(LocalDateTime flightClosedAt) { this.flightClosedAt = flightClosedAt; }

    public String getFlightClosedBy() { return flightClosedBy; }
    public void setFlightClosedBy(String flightClosedBy) { this.flightClosedBy = flightClosedBy; }

    public String getSource() { return source; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
