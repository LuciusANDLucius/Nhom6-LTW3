package com.example.flightservice.pricecompare;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * Lấy giá tham khảo từ Google Flights qua SerpApi. CHỈ ĐỌC: không ghi gì vào bảng chuyến bay.
 * Chỉ lấy chuyến bay thẳng đúng tuyến. Khóa API đọc từ biến môi trường SERPAPI_API_KEY.
 */
@Component
public class SerpApiPriceProvider implements PriceComparisonProvider {
    private static final Logger log = LoggerFactory.getLogger(SerpApiPriceProvider.class);
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final RestTemplate restTemplate;

    @Value("${price-compare.serpapi.endpoint}")
    private String endpoint;

    @Value("${price-compare.serpapi.api-key:}")
    private String apiKey;

    public SerpApiPriceProvider(@Value("${price-compare.serpapi.timeout-ms:25000}") int timeoutMs) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(timeoutMs);
        factory.setReadTimeout(timeoutMs);
        this.restTemplate = new RestTemplate(factory);
    }

    public boolean hasApiKey() {
        return apiKey != null && !apiKey.isBlank();
    }

    @Override
    public String name() {
        return "Google Flights (SerpApi)";
    }

    @Override
    public List<PriceQuote> fetch(String from, String to, LocalDate date) throws ProviderException {
        JsonNode root;
        try {
            String url = UriComponentsBuilder.fromHttpUrl(endpoint)
                    .queryParam("departure_id", from)
                    .queryParam("arrival_id", to)
                    .queryParam("outbound_date", date.toString())
                    .queryParam("type", 2)
                    .queryParam("currency", "VND")
                    .queryParam("hl", "vi")
                    .queryParam("api_key", apiKey)
                    .toUriString();
            root = restTemplate.getForObject(url, JsonNode.class);
        } catch (Exception e) {
            // Thông báo lỗi của RestTemplate chứa cả URL (có khóa API), nên chỉ ghi tên loại lỗi
            log.warn("Gọi SerpApi lỗi: {}", e.getClass().getSimpleName());
            throw new ProviderException("Không gọi được nguồn giá tham khảo");
        }
        if (root == null) {
            throw new ProviderException("Nguồn giá tham khảo trả về dữ liệu rỗng");
        }
        if (root.hasNonNull("error")) {
            // Nội dung lỗi do SerpApi trả về không chứa khóa API nên ghi log được (cắt ngắn)
            String error = root.path("error").asText();
            if (error.contains("hasn't returned any results")) {
                return List.of();   // Google không có dữ liệu cho chặng/ngày này: không phải lỗi hệ thống
            }
            log.warn("SerpApi báo lỗi cho {} -> {} ngày {}: {}", from, to, date,
                    error.length() > 150 ? error.substring(0, 150) : error);
            throw new ProviderException("Nguồn giá tham khảo trả về lỗi");
        }

        List<PriceQuote> quotes = new ArrayList<>();
        collect(root.path("best_flights"), from, to, quotes);
        collect(root.path("other_flights"), from, to, quotes);
        return quotes;
    }

    // Chỉ giữ hành trình bay thẳng (1 chặng) đúng tuyến đã hỏi
    private void collect(JsonNode results, String from, String to, List<PriceQuote> out) {
        for (JsonNode result : results) {
            JsonNode legs = result.path("flights");
            long price = result.path("price").asLong(0);
            if (legs.size() != 1 || price <= 0) {
                continue;
            }
            JsonNode leg = legs.get(0);
            if (!from.equalsIgnoreCase(leg.path("departure_airport").path("id").asText())
                    || !to.equalsIgnoreCase(leg.path("arrival_airport").path("id").asText())) {
                continue;
            }
            LocalDateTime dep = parse(leg.path("departure_airport").path("time").asText(null));
            LocalDateTime arr = parse(leg.path("arrival_airport").path("time").asText(null));
            out.add(new PriceQuote(
                    leg.path("airline").asText("Không rõ"),
                    leg.path("flight_number").asText("").replaceAll("\\s+", ""),
                    dep, arr, price));
        }
    }

    private LocalDateTime parse(String raw) {
        try {
            return raw == null ? null : LocalDateTime.parse(raw.trim(), TIME_FORMAT);
        } catch (Exception e) {
            return null;
        }
    }
}
