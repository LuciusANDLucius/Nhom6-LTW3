package com.example.airlineapi.exception;

// Xung đột dữ liệu (VD: ghế đã bán / đã bị hãng khóa) -> HTTP 409
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
