package com.example.airlineapi.model;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Tồn kho & trạng thái ghế thuộc HÃNG BAY (Single Source of Truth).
 * Chỉ hãng bay (AIRLINE_ADMIN / FLIGHT_OPERATOR) mới được thay đổi trạng thái ghế thủ công,
 * sau đó phát sự kiện RabbitMQ sang flight-service (Sàn) để cập nhật hiển thị.
 */
@Entity
@Table(
        name = "airline_seats",
        uniqueConstraints = @UniqueConstraint(name = "uk_airline_seat_flight_num", columnNames = {"flight_id", "seat_number"})
)
public class AirlineSeatRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "flight_id", nullable = false, length = 64)
    private String flightId;

    @Column(name = "flight_number", nullable = false, length = 20)
    private String flightNumber;

    @Column(name = "flight_date", nullable = false)
    private LocalDate flightDate;

    @Column(name = "seat_number", nullable = false, length = 10)
    private String seatNumber;

    @Column(name = "seat_class", nullable = false, length = 20)
    private String seatClass; // BUSINESS | ECONOMY

    @Column(nullable = false, length = 20)
    private String status; // AVAILABLE | HELD | BOOKED | BLOCKED

    // Mã đặt chỗ đang sở hữu ghế (khi BOOKED qua API đối tác /v1/partner); null nếu ghế trống / khóa
    @Column(name = "booking_code", length = 20)
    private String bookingCode;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public AirlineSeatRecord() {
    }

    public AirlineSeatRecord(String flightId, String flightNumber, LocalDate flightDate,
                             String seatNumber, String seatClass, String status) {
        this.flightId = flightId;
        this.flightNumber = flightNumber;
        this.flightDate = flightDate;
        this.seatNumber = seatNumber;
        this.seatClass = seatClass;
        this.status = status;
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFlightId() { return flightId; }
    public void setFlightId(String flightId) { this.flightId = flightId; }

    public String getFlightNumber() { return flightNumber; }
    public void setFlightNumber(String flightNumber) { this.flightNumber = flightNumber; }

    public LocalDate getFlightDate() { return flightDate; }
    public void setFlightDate(LocalDate flightDate) { this.flightDate = flightDate; }

    public String getSeatNumber() { return seatNumber; }
    public void setSeatNumber(String seatNumber) { this.seatNumber = seatNumber; }

    public String getSeatClass() { return seatClass; }
    public void setSeatClass(String seatClass) { this.seatClass = seatClass; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getBookingCode() { return bookingCode; }
    public void setBookingCode(String bookingCode) { this.bookingCode = bookingCode; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
