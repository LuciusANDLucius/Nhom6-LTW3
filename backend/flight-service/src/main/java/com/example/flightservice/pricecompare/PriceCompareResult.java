package com.example.flightservice.pricecompare;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Kết quả so sánh giá. Luôn trả về được (không ném lỗi): nếu không lấy được thì available = false và có lý do,
 * để giao diện chỉ ẩn khối này đi mà luồng đặt vé không bị ảnh hưởng.
 * reason: DISABLED | NO_API_KEY | QUOTA_EXCEEDED | PROVIDER_ERROR | NO_DATA
 */
public class PriceCompareResult implements Serializable {
    private static final long serialVersionUID = 1L;

    private final boolean available;
    private final String reason;
    private final String source;
    private final LocalDateTime fetchedAt;
    private final List<PriceQuote> cheapestByAirline;   // mỗi hãng một mức giá rẻ nhất
    private final List<PriceQuote> quotes;              // các chuyến rẻ nhất, tăng dần theo giá

    private PriceCompareResult(boolean available, String reason, String source, LocalDateTime fetchedAt,
                               List<PriceQuote> cheapestByAirline, List<PriceQuote> quotes) {
        this.available = available;
        this.reason = reason;
        this.source = source;
        this.fetchedAt = fetchedAt;
        this.cheapestByAirline = cheapestByAirline;
        this.quotes = quotes;
    }

    public static PriceCompareResult ok(String source, List<PriceQuote> cheapestByAirline, List<PriceQuote> quotes) {
        return new PriceCompareResult(true, null, source, LocalDateTime.now(), cheapestByAirline, quotes);
    }

    public static PriceCompareResult unavailable(String reason) {
        return new PriceCompareResult(false, reason, null, LocalDateTime.now(), List.of(), List.of());
    }

    public boolean isAvailable() { return available; }
    public String getReason() { return reason; }
    public String getSource() { return source; }
    public LocalDateTime getFetchedAt() { return fetchedAt; }
    public List<PriceQuote> getCheapestByAirline() { return cheapestByAirline; }
    public List<PriceQuote> getQuotes() { return quotes; }
}
