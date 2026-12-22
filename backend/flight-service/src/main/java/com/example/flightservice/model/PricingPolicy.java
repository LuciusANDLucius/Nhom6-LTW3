package com.example.flightservice.model;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Biểu giá, phí và thuế do SÀN BÁN VÉ quyết định (bảng pricing_policy trong flight_db).
 * Hãng bay chỉ cung cấp giá gốc (airlineBaseFare); sàn quyết định giá bán lẻ, phí dịch vụ, phí sân bay và thuế VAT.
 */
@Entity
@Table(name = "pricing_policy")
public class PricingPolicy {
    public static final Long SINGLETON_ID = 1L;

    @Id
    private Long id = SINGLETON_ID;

    // % điều chỉnh giá bán của sàn so với giá gốc hãng (VD: 5.00 = +5%)
    @Column(name = "markup_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal markupPercent = BigDecimal.valueOf(5.00);

    // Phí dịch vụ xuất vé của sàn / hành khách (VND)
    @Column(name = "platform_service_fee", nullable = false, precision = 12, scale = 0)
    private BigDecimal platformServiceFee = BigDecimal.valueOf(120000);

    // Phí sân bay & soi chiếu an ninh / hành khách (VND)
    @Column(name = "airport_fee", nullable = false, precision = 12, scale = 0)
    private BigDecimal airportFee = BigDecimal.valueOf(250000);

    // Phí quản trị hệ thống / hành khách (VND)
    @Column(name = "admin_fee", nullable = false, precision = 12, scale = 0)
    private BigDecimal adminFee = BigDecimal.valueOf(80000);

    // Thuế VAT (%) áp dụng trên tiền vé và phí dịch vụ
    @Column(name = "vat_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal vatRate = BigDecimal.valueOf(10.00);

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    public PricingPolicy() {}

    /** Tính giá bán của sàn từ giá gốc của hãng, làm tròn đến 1.000 VND. */
    public BigDecimal computePlatformFare(BigDecimal airlineBaseFare) {
        if (airlineBaseFare == null || airlineBaseFare.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        double factor = 1.0 + (markupPercent == null ? 0.0 : markupPercent.doubleValue() / 100.0);
        long rounded = Math.round(airlineBaseFare.doubleValue() * factor / 1000.0) * 1000L;
        return BigDecimal.valueOf(Math.max(1000L, rounded));
    }

    // Giá bán: giá sàn chốt tay nếu vẫn cao hơn giá gốc hãng, ngược lại tính theo biên độ (không bán dưới giá gốc).
    // platformPrice vẫn được giữ lại, hãng hạ giá gốc thì giá chốt tay áp dụng trở lại.
    public BigDecimal sellingFare(BigDecimal platformPrice, BigDecimal airlineBaseFare) {
        if (platformPrice != null && (airlineBaseFare == null || platformPrice.compareTo(airlineBaseFare) > 0)) {
            return platformPrice;
        }
        return computePlatformFare(airlineBaseFare);
    }

    public long perPassengerTotalFees() {
        long s = platformServiceFee == null ? 0L : platformServiceFee.longValue();
        long a = airportFee == null ? 0L : airportFee.longValue();
        long ad = adminFee == null ? 0L : adminFee.longValue();
        return s + a + ad;
    }

    public long estimateTaxForSingleEco(BigDecimal platformFare) {
        long fare = platformFare == null ? 0L : platformFare.longValue();
        long serviceAndAdmin = (platformServiceFee == null ? 0L : platformServiceFee.longValue())
                + (adminFee == null ? 0L : adminFee.longValue());
        double vat = vatRate == null ? 0.0 : vatRate.doubleValue() / 100.0;
        return Math.round((fare + serviceAndAdmin) * vat);
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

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

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
