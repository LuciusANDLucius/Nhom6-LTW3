package com.flight.booking.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "tickets")
@Getter
@Setter
@NoArgsConstructor
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", nullable = false)
    private Booking booking;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "flight_id", nullable = false)
    private Flight flight;

    @Column(nullable = false, length = 100)
    private String passengerName;

    @Column(length = 30)
    private String passengerIdCard; // CCCD / Hộ chiếu

    @Column(nullable = false, length = 20)
    private String passengerType = "ADULT"; // ADULT, CHILD, INFANT

    @Column(length = 10)
    private String seatNumber; // e.g. 14A, 14B

    @Column(nullable = false, length = 30)
    private String seatClass; // ECONOMY, BUSINESS

    private Double baseFare = 0.0; // Giá vé gốc chưa thuế phí

    private Double airportFee = 0.0; // Chi phí sân bay đi + đến + soi chiếu an ninh

    private Double surcharge = 0.0; // Phụ phí nhiên liệu & quản trị hệ thống

    private Double taxAmount = 0.0; // Thuế VAT

    @Column(nullable = false)
    private Double price; // Tổng thành tiền của vé (baseFare + airportFee + surcharge + taxAmount)

    @Column(nullable = false, length = 30)
    private String ticketStatus = "CONFIRMED"; // CONFIRMED, CHECKED_IN, CANCELLED

    public Ticket(Booking booking, Flight flight, String passengerName, String passengerIdCard,
                  String passengerType, String seatNumber, String seatClass, Double price, String ticketStatus) {
        this.booking = booking;
        this.flight = flight;
        this.passengerName = passengerName;
        this.passengerIdCard = passengerIdCard;
        this.passengerType = passengerType;
        this.seatNumber = seatNumber;
        this.seatClass = seatClass;
        this.baseFare = price;
        this.price = price;
        this.ticketStatus = ticketStatus;
    }

    public Ticket(Booking booking, Flight flight, String passengerName, String passengerIdCard,
                  String passengerType, String seatNumber, String seatClass,
                  Double baseFare, Double airportFee, Double surcharge, Double taxAmount,
                  Double price, String ticketStatus) {
        this.booking = booking;
        this.flight = flight;
        this.passengerName = passengerName;
        this.passengerIdCard = passengerIdCard;
        this.passengerType = passengerType;
        this.seatNumber = seatNumber;
        this.seatClass = seatClass;
        this.baseFare = baseFare;
        this.airportFee = airportFee;
        this.surcharge = surcharge;
        this.taxAmount = taxAmount;
        this.price = price;
        this.ticketStatus = ticketStatus;
    }
}
