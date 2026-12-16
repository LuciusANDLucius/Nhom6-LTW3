package com.example.airlineapi.service;

import com.example.airlineapi.dto.ChaosRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Random;

/**
 * Giả lập sự cố của hãng để chứng minh khả năng chịu lỗi của hệ thống gọi sang:
 * thêm độ trễ và/hoặc trả lỗi 503 theo xác suất. Mặc định TẮT, đặt qua POST /v1/admin/chaos.
 */
@Service
public class ChaosService {
    private volatile boolean enabled = false;
    private volatile long latencyMs = 0;
    private volatile double errorRate = 0;
    private final Random random = new Random();

    public void configure(ChaosRequest request) {
        if (request.getLatencyMs() < 0 || request.getLatencyMs() > 60000) {
            throw new IllegalArgumentException("latencyMs phải từ 0 đến 60000");
        }
        if (request.getErrorRate() < 0 || request.getErrorRate() > 1) {
            throw new IllegalArgumentException("errorRate phải từ 0 đến 1");
        }
        this.latencyMs = request.getLatencyMs();
        this.errorRate = request.getErrorRate();
        this.enabled = request.isEnabled();
    }

    public ChaosRequest current() {
        ChaosRequest r = new ChaosRequest();
        r.setEnabled(enabled);
        r.setLatencyMs(latencyMs);
        r.setErrorRate(errorRate);
        return r;
    }

    /** Gọi ở đầu mỗi request tới /v1/flights/** và /v1/airports/**. */
    public void apply() {
        if (!enabled) {
            return;
        }
        if (latencyMs > 0) {
            try {
                Thread.sleep(latencyMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        if (errorRate > 0 && random.nextDouble() < errorRate) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Hệ thống hãng bay tạm gián đoạn (giả lập)");
        }
    }
}
