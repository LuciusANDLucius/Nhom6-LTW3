package com.flight.booking.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "flights")
@Getter
@Setter
@NoArgsConstructor
public class Flight {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String flightNumber; // e.g. VN123, VJ198

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "airline_id", nullable = false)
    private Airline airline;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "departure_airport_id", nullable = false)
    private Airport departureAirport;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "arrival_airport_id", nullable = false)
    private Airport arrivalAirport;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "airplane_id", nullable = false)
    private Airplane airplane;

    @Column(nullable = false)
    @DateTimeFormat(pattern = "yyyy-MM-dd'T'HH:mm")
    private LocalDateTime departureTime;

    @Column(nullable = false)
    @DateTimeFormat(pattern = "yyyy-MM-dd'T'HH:mm")
    private LocalDateTime arrivalTime;

    @Column(nullable = false)
    private Double basePrice; // Giá vé cơ bản chưa thuế phí (VND)

    private Double airportFeeAmount = 0.0; // Tổng chi phí sân bay đi + đến (VND)

    private Double surchargeAmount = 0.0; // Phụ phí nhiên liệu & quản trị hệ thống (VND)

    private Double taxAmount = 0.0; // Thuế VAT (VND)

    private Double totalEstimatedPrice = 0.0; // Tổng giá vé trọn gói sau thuế & phí sân bay (VND)

    @Column(nullable = false, length = 30)
    private String status = "SCHEDULED"; // SCHEDULED, DELAYED, BOARDING, DEPARTED, ARRIVED, CANCELLED

    @Column(length = 500)
    private String notes;

    @OneToMany(mappedBy = "flight", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<FlightSeatClass> seatClasses = new ArrayList<>();

    public Flight(String flightNumber, Airline airline, Airport departureAirport, Airport arrivalAirport,
                  Airplane airplane, LocalDateTime departureTime, LocalDateTime arrivalTime,
                  Double basePrice, String status, String notes) {
        this.flightNumber = flightNumber;
        this.airline = airline;
        this.departureAirport = departureAirport;
        this.arrivalAirport = arrivalAirport;
        this.airplane = airplane;
        this.departureTime = departureTime;
        this.arrivalTime = arrivalTime;
        this.basePrice = basePrice;
        this.status = status;
        this.notes = notes;
    }
}
