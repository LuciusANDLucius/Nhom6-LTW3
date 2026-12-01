package com.flight.booking.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "flight_seat_classes")
@Getter
@Setter
@NoArgsConstructor
public class FlightSeatClass {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "flight_id", nullable = false)
    private Flight flight;

    @Column(nullable = false, length = 30)
    private String seatClass; // ECONOMY (Phổ thông), BUSINESS (Thương gia), FIRST (Hạng nhất)

    @Column(nullable = false)
    private Double price;

    @Column(nullable = false)
    private Integer totalSeats;

    @Column(nullable = false)
    private Integer availableSeats;

    public FlightSeatClass(Flight flight, String seatClass, Double price, Integer totalSeats, Integer availableSeats) {
        this.flight = flight;
        this.seatClass = seatClass;
        this.price = price;
        this.totalSeats = totalSeats;
        this.availableSeats = availableSeats;
    }
}

