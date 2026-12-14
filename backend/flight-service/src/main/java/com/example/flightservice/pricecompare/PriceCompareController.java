package com.example.flightservice.pricecompare;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/price-compare")
public class PriceCompareController {
    private final PriceCompareService service;

    public PriceCompareController(PriceCompareService service) {
        this.service = service;
    }

    // Công khai: giao diện hỏi trước xem tính năng có bật không để ẩn / hiện khối so sánh giá
    @GetMapping("/status")
    public Map<String, Object> status() {
        int used = service.usedToday();
        return Map.of("enabled", service.isEnabled(),
                "dailyLimit", service.getDailyLimit(),
                "remainingToday", Math.max(0, service.getDailyLimit() - used));
    }

    // /api/price-compare?from=SGN&to=HAN&date=2026-12-10
    @GetMapping
    public PriceCompareResult compare(@RequestParam String from,
                                      @RequestParam String to,
                                      @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.compare(from, to, date);
    }
}
