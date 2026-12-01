package com.flight.booking.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String pnr; // Mã đặt chỗ (VD: SKY12345)

    @Column(nullable = false)
    private String passengerName;

    @Column(nullable = false)
    private String passengerEmail;

    @Column(nullable = false)
    private Double totalAmount;

    @Column(nullable = false, length = 20)
    private String status = "PENDING"; // PENDING, PAID, CANCELLED, REFUNDED

    private LocalDateTime bookingDate = LocalDateTime.now();

    private Double subTotalAmount = 0.0;
    private Double totalAirportFees = 0.0;
    private Double totalTaxAndSurcharges = 0.0;
    private String paymentStatus = "PENDING";
    private String paymentMethod;
    private String note;
    private String contactPhone; // Số điện thoại người đặt
    private String contactName; // Tên người liên hệ

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    public Booking(String pnr, User user, String passengerName, String passengerEmail, String passengerPhone,
                   Double totalAmount, String status, String paymentMethod, String note) {
        this.pnr = pnr;
        this.user = user;
        this.passengerName = passengerName;
        this.contactName = passengerName;
        this.passengerEmail = passengerEmail;
        this.contactPhone = passengerPhone;
        this.totalAmount = totalAmount;
        this.status = status;
        this.paymentMethod = paymentMethod;
        this.note = note;
    }

}
