package com.example.flightservice.provider;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Kéo lịch bay từ airline-api. Chịu lỗi bằng Resilience4j:
 * - Timeout: RestTemplate chờ tối đa 1 giây để kết nối, 3 giây để đọc.
 * - Retry: thử lại 1 lần nếu lỗi mạng hoặc lỗi 5xx (chỉ GET nên an toàn khi lặp lại).
 * - CircuitBreaker: lỗi liên tục thì mở mạch, các lần sau bị chặn ngay (không chờ) trong 30 giây.
 * Tự động chia lô tối đa 30 ngày/lần gọi để phù hợp giới hạn của airline-api.
 */
@Component
public class RestFlightDataProvider implements FlightDataProvider {
    private static final int MAX_CHUNK_DAYS = 30;

    private final RestTemplate restTemplate;
    private final String baseUrl;

    public RestFlightDataProvider(@Value("${airline-api.base-url}") String baseUrl) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(1000);
        factory.setReadTimeout(3000);
        this.restTemplate = new RestTemplate(factory);
        this.baseUrl = baseUrl;
    }

    @Override
    public String sourceName() {
        return "AIRLINE_API";
    }

    @Override
    @CircuitBreaker(name = "airlineApi")
    @Retry(name = "airlineApi")
    public List<FlightData> fetch(LocalDate dateFrom, LocalDate dateTo) {
        List<FlightData> all = new ArrayList<>();
        LocalDate cursor = dateFrom;
        while (!cursor.isAfter(dateTo)) {
            LocalDate chunkEnd = cursor.plusDays(MAX_CHUNK_DAYS - 1L);
            if (chunkEnd.isAfter(dateTo)) {
                chunkEnd = dateTo;
            }
            String url = UriComponentsBuilder.fromHttpUrl(baseUrl + "/v1/flights")
                    .queryParam("dateFrom", cursor)
                    .queryParam("dateTo", chunkEnd)
                    .toUriString();
            FlightData[] data = restTemplate.getForObject(url, FlightData[].class);
            if (data != null) {
                all.addAll(Arrays.asList(data));
            }
            cursor = chunkEnd.plusDays(1);
        }
        return all;
    }
}
