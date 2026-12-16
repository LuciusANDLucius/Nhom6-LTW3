package com.example.flightservice.pricecompare;

import com.example.flightservice.exception.BadRequestException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Tính năng mở rộng "so sánh giá thị trường". Tách khỏi luồng đặt vé:
 * - Mặc định TẮT (price-compare.enabled=false).
 * - Chỉ đọc, không ghi vào bảng chuyến bay.
 * - Kết quả thành công được cache trong Redis (price-compare.cache-hours giờ); kết quả lỗi không cache.
 * - Có hạn mức số lần gọi nguồn ngoài mỗi ngày (price-compare.daily-limit) để không cạn lượt API.
 * - Mọi lỗi đều trả về available = false chứ không ném lỗi.
 */
@Service
public class PriceCompareService {
    private static final Logger log = LoggerFactory.getLogger(PriceCompareService.class);

    private final SerpApiPriceProvider provider;
    private final StringRedisTemplate redis;

    @Value("${price-compare.enabled:false}")
    private boolean enabled;

    @Value("${price-compare.daily-limit:20}")
    private int dailyLimit;

    public PriceCompareService(SerpApiPriceProvider provider, StringRedisTemplate redis) {
        this.provider = provider;
        this.redis = redis;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public int getDailyLimit() {
        return dailyLimit;
    }

    // Số lượt đã dùng hôm nay (không làm tăng bộ đếm)
    public int usedToday() {
        try {
            String value = redis.opsForValue().get(quotaKey());
            return value == null ? 0 : Integer.parseInt(value);
        } catch (RuntimeException e) {
            return 0;
        }
    }

    // Hàm này chỉ chạy khi cache chưa có: tức là mỗi lần chạy thật sự là một lượt gọi nguồn ngoài.
    // Cache kết quả thành công và cả NO_DATA (hỏi lại cùng chặng + ngày không tốn thêm lượt); các lỗi khác không cache.
    @Cacheable(value = "priceCompare",
            key = "#from.trim().toUpperCase() + '-' + #to.trim().toUpperCase() + '-' + #date",
            unless = "#result == null || (!#result.available && #result.reason != 'NO_DATA')")
    public PriceCompareResult compare(String from, String to, LocalDate date) {
        String dep = from.trim().toUpperCase();
        String arr = to.trim().toUpperCase();
        if (!dep.matches("[A-Z]{3}") || !arr.matches("[A-Z]{3}") || dep.equals(arr)) {
            throw new BadRequestException("Mã sân bay đi và đến phải khác nhau và gồm 3 chữ cái!");
        }
        if (date.isBefore(LocalDate.now()) || date.isAfter(LocalDate.now().plusDays(300))) {
            throw new BadRequestException("Ngày bay phải từ hôm nay đến 300 ngày tới!");
        }

        if (!enabled) {
            return PriceCompareResult.unavailable("DISABLED");
        }
        if (!provider.hasApiKey()) {
            return PriceCompareResult.unavailable("NO_API_KEY");
        }
        if (!takeQuota()) {
            return PriceCompareResult.unavailable("QUOTA_EXCEEDED");
        }

        try {
            List<PriceQuote> all = provider.fetch(dep, arr, date);
            if (all.isEmpty()) {
                return PriceCompareResult.unavailable("NO_DATA");
            }
            List<PriceQuote> sorted = all.stream().sorted(Comparator.comparingLong(PriceQuote::getPrice)).toList();

            Map<String, PriceQuote> cheapest = new LinkedHashMap<>();
            for (PriceQuote q : sorted) {
                cheapest.putIfAbsent(q.getAirline(), q);
            }
            return PriceCompareResult.ok(provider.name(), new ArrayList<>(cheapest.values()),
                    sorted.stream().limit(10).toList());
        } catch (PriceComparisonProvider.ProviderException e) {
            return PriceCompareResult.unavailable("PROVIDER_ERROR");
        }
    }

    // Tăng bộ đếm trong ngày; Redis không dùng được thì KHÔNG gọi nguồn ngoài (bảo vệ hạn mức)
    private boolean takeQuota() {
        try {
            Long count = redis.opsForValue().increment(quotaKey());
            if (count != null && count == 1) {
                redis.expire(quotaKey(), Duration.ofHours(26));
            }
            return count != null && count <= dailyLimit;
        } catch (RuntimeException e) {
            log.warn("Không đọc được bộ đếm hạn mức trong Redis nên bỏ qua việc so sánh giá");
            return false;
        }
    }

    private String quotaKey() {
        return "price-compare:quota:" + LocalDate.now();
    }
}
