package com.example.airlineapi.dto;

import java.time.LocalDate;
import java.util.List;

// Body của POST /v1/admin/flights/batch (tạo lịch bay định kỳ theo khoảng ngày và thứ trong tuần)
public class BatchCreateFlightRequest {
    private String flightNumber;
    private String airline;
    private String from;
    private String to;
    private String aircraftCode;
    private String aircraftType;
    private Integer legSequence;
    private String gate;
    private String departureTimeOfDay; // "HH:mm", VD: "08:30"
    private Integer durationMinutes;
    private Long baseFare;
    private LocalDate dateFrom;
    private LocalDate dateTo;
    private List<Integer> daysOfWeek;  // 1 (Thứ 2) .. 7 (Chủ nhật); để trống = tất cả các ngày
    private String publishStatus;      // DRAFT | PUBLISHED (mặc định DRAFT để rà soát trước khi phát hành)

    public String getFlightNumber() { return flightNumber; }
    public void setFlightNumber(String flightNumber) { this.flightNumber = flightNumber; }

    public String getAirline() { return airline; }
    public void setAirline(String airline) { this.airline = airline; }

    public String getFrom() { return from; }
    public void setFrom(String from) { this.from = from; }

    public String getTo() { return to; }
    public void setTo(String to) { this.to = to; }

    public String getAircraftCode() { return aircraftCode; }
    public void setAircraftCode(String aircraftCode) { this.aircraftCode = aircraftCode; }

    public String getAircraftType() { return aircraftType; }
    public void setAircraftType(String aircraftType) { this.aircraftType = aircraftType; }

    public Integer getLegSequence() { return legSequence; }
    public void setLegSequence(Integer legSequence) { this.legSequence = legSequence; }

    public String getGate() { return gate; }
    public void setGate(String gate) { this.gate = gate; }

    public String getDepartureTimeOfDay() { return departureTimeOfDay; }
    public void setDepartureTimeOfDay(String departureTimeOfDay) { this.departureTimeOfDay = departureTimeOfDay; }

    public Integer getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(Integer durationMinutes) { this.durationMinutes = durationMinutes; }

    public Long getBaseFare() { return baseFare; }
    public void setBaseFare(Long baseFare) { this.baseFare = baseFare; }

    public LocalDate getDateFrom() { return dateFrom; }
    public void setDateFrom(LocalDate dateFrom) { this.dateFrom = dateFrom; }

    public LocalDate getDateTo() { return dateTo; }
    public void setDateTo(LocalDate dateTo) { this.dateTo = dateTo; }

    public List<Integer> getDaysOfWeek() { return daysOfWeek; }
    public void setDaysOfWeek(List<Integer> daysOfWeek) { this.daysOfWeek = daysOfWeek; }

    public String getPublishStatus() { return publishStatus; }
    public void setPublishStatus(String publishStatus) { this.publishStatus = publishStatus; }
}
