package com.flight.booking.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "airplanes")
@Getter
@Setter
@NoArgsConstructor
public class Airplane {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code; // VN-A891

    @Column(nullable = false, length = 100)
    private String model; // Boeing 787-9, Airbus A321neo

    @Column(nullable = false)
    private Integer totalSeats;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "airline_id", nullable = false)
    private Airline airline;

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE"; // ACTIVE, MAINTENANCE

    public Airplane(String code, String model, Integer totalSeats, Airline airline, String status) {
        this.code = code;
        this.model = model;
        this.totalSeats = totalSeats;
        this.airline = airline;
        this.status = status;
    }
}

