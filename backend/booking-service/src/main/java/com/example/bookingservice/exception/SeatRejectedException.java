package com.example.bookingservice.exception;

// Hãng từ chối chốt ghế (ghế đã bán ở kênh khác / bị hãng khóa / chuyến không còn bán) -> HTTP 409
public class SeatRejectedException extends RuntimeException {
    public SeatRejectedException(String message) {
        super(message);
    }
}
