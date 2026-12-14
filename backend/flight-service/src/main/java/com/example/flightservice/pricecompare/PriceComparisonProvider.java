package com.example.flightservice.pricecompare;

import java.time.LocalDate;
import java.util.List;

/**
 * Nguồn giá tham khảo. Hiện có một cài đặt dùng SerpApi (Google Flights); sau này có thể thay bằng nguồn khác
 * mà không phải sửa PriceCompareService.
 */
public interface PriceComparisonProvider {
    String name();

    /** Lấy giá tham khảo; ném ProviderException nếu nguồn lỗi hoặc không phản hồi. */
    List<PriceQuote> fetch(String from, String to, LocalDate date) throws ProviderException;

    class ProviderException extends Exception {
        public ProviderException(String message) {
            super(message);
        }
    }
}
