package com.flight.booking.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "airlines")
@Getter
@Setter
@NoArgsConstructor
public class Airline {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 10)
    private String code; // VN, VJ, QH, VU

    @Column(nullable = false, length = 100)
    private String name; // Vietnam Airlines, Vietjet Air...

    private String logoUrl;

    @Column(length = 50)
    private String country = "Việt Nam";

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE"; // ACTIVE, INACTIVE

    public Airline(String code, String name, String logoUrl, String country, String status) {
        this.code = code;
        this.name = name;
        this.logoUrl = logoUrl;
        this.country = country;
        this.status = status;
    }
}

