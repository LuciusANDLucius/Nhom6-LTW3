package com.example.bookingservice.exception;

// Không gọi được hệ thống hãng (mất kết nối, quá thời gian chờ, lỗi 5xx, mạch đang mở) -> HTTP 503
public class AirlineUnavailableException extends RuntimeException {
    public AirlineUnavailableException(String message) {
        super(message);
    }
}
