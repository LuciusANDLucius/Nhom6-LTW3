package com.example.bookingservice.dto;

import java.math.BigDecimal;
import java.util.List;

// Bảng kê minh bạch giá vé do SÀN quyết định: Giá vé sàn + Phí dịch vụ/quản trị + Phí sân bay + Thuế VAT + Dịch vụ thêm
public record PriceBreakdown(
        BigDecimal platformUnitFare,   // Giá cơ sở 1 khách do sàn bán (chưa nhân hạng vé)
        String fareClass,
        int passengerCount,
        BigDecimal baseTicketPrice,    // Giá vé theo hạng (đã trừ mã giảm nếu có)
        String voucherCode,            // Mã voucher áp dụng (null nếu không dùng)
        BigDecimal discountAmount,     // Số tiền giảm từ voucher
        BigDecimal serviceFeeAmount,   // Phí dịch vụ sàn + phí quản trị
        BigDecimal airportFeeAmount,   // Phí sân bay & soi chiếu an ninh
        BigDecimal vatRate,            // % thuế VAT
        BigDecimal taxAmount,          // Tiền thuế VAT
        BigDecimal servicesAmount,     // Dịch vụ bổ sung (hành lý, suất ăn, chọn ghế...)
        BigDecimal totalPrice,
        List<Line> lines) {            // bảng kê theo từng hành khách, đúng thứ tự gửi lên

    public record Line(String type, BigDecimal fare, BigDecimal serviceFee, BigDecimal airportFee,
                       BigDecimal baggage, BigDecimal extras, BigDecimal insurance, BigDecimal seat) {
    }
}
