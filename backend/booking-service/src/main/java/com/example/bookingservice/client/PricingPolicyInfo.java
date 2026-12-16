package com.example.bookingservice.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.math.BigDecimal;

// Chính sách phí + thuế do SÀN quyết định (lấy từ flight-service /api/pricing/policy)
@JsonIgnoreProperties(ignoreUnknown = true)
public class PricingPolicyInfo {
    private BigDecimal markupPercent = BigDecimal.valueOf(5.0);
    private BigDecimal platformServiceFee = BigDecimal.valueOf(120000);
    private BigDecimal airportFee = BigDecimal.valueOf(250000);
    private BigDecimal adminFee = BigDecimal.valueOf(80000);
    private BigDecimal vatRate = BigDecimal.valueOf(10.0);

    public static PricingPolicyInfo defaults() {
        return new PricingPolicyInfo();
    }

    public BigDecimal getMarkupPercent() { return markupPercent; }
    public void setMarkupPercent(BigDecimal markupPercent) { this.markupPercent = markupPercent; }

    public BigDecimal getPlatformServiceFee() { return platformServiceFee; }
    public void setPlatformServiceFee(BigDecimal platformServiceFee) { this.platformServiceFee = platformServiceFee; }

    public BigDecimal getAirportFee() { return airportFee; }
    public void setAirportFee(BigDecimal airportFee) { this.airportFee = airportFee; }

    public BigDecimal getAdminFee() { return adminFee; }
    public void setAdminFee(BigDecimal adminFee) { this.adminFee = adminFee; }

    public BigDecimal getVatRate() { return vatRate; }
    public void setVatRate(BigDecimal vatRate) { this.vatRate = vatRate; }
}
