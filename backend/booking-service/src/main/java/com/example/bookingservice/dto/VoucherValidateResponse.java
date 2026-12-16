package com.example.bookingservice.dto;

import java.math.BigDecimal;

public record VoucherValidateResponse(
        boolean valid,
        String code,
        String description,
        String discountType,
        BigDecimal discountValue,
        BigDecimal discountAmount,
        String message) {
    public static VoucherValidateResponse invalid(String code, String message) {
        return new VoucherValidateResponse(false, code, null, null, null, BigDecimal.ZERO, message);
    }
}
