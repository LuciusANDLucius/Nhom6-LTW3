package com.example.airlineapi.dto;

// Body của POST /v1/admin/chaos
public class ChaosRequest {
    private boolean enabled;
    private long latencyMs;
    private double errorRate;

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }

    public long getLatencyMs() { return latencyMs; }
    public void setLatencyMs(long latencyMs) { this.latencyMs = latencyMs; }

    public double getErrorRate() { return errorRate; }
    public void setErrorRate(double errorRate) { this.errorRate = errorRate; }
}
