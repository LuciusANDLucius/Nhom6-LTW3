package com.flight.booking.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FareBreakdownDTO {

    private String departureAirportCode;
    private String departureAirportName;
    private String arrivalAirportCode;
    private String arrivalAirportName;
    private String airlineName;
    private String seatClass;     // ECONOMY, BUSINESS
    private String passengerType; // ADULT, CHILD, INFANT

    private double rawBasePrice;           // Giá cơ bản gốc của chuyến bay
    private double seatAdjustedBaseFare;   // Giá vé sau hệ số hạng ghế & đối tượng khách

    // Chi phí tại sân bay khởi hành (Đi)
    private double departurePscFee;        // Phí phục vụ hành khách (PSC)
    private double departureSecurityFee;   // Phí soi chiếu an ninh
    private double departureInfraGroundFee;// Phí hạ tầng & mặt đất sân bay đi
    private double departureAirportTotal;  // Tổng chi phí sân bay đi

    // Chi phí tại sân bay hạ cánh (Đến)
    private double arrivalInfraGroundFee;  // Phí hạ tầng & mặt đất sân bay đến
    private double specificAirportSurcharge; // Phụ phí sân bay đặc thù từ bảng TaxFeeConfig

    // Tổng chi phí cảng hàng không (2 đầu sân bay)
    private double totalAirportFees;

    // Phụ phí nhiên liệu & quản trị hệ thống hãng bay
    private double totalSurcharges;

    // Thuế Nhà nước (VAT...)
    private double vatPercent;
    private double totalTaxAmount;

    // Tổng giá vé trọn gói sau thuế & phí sân bay
    private double totalFinalPrice;

    @Builder.Default
    private List<FeeLineItem> lineItems = new ArrayList<>();

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FeeLineItem {
        private String code;
        private String name;
        private String categoryLabel;
        private String explanation;
        private double amount;
    }
}
