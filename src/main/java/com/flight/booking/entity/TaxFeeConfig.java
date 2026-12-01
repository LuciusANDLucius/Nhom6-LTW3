package com.flight.booking.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "tax_fee_configs")
@Getter
@Setter
@NoArgsConstructor
public class TaxFeeConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String code; // VAT_DOMESTIC, FUEL_SURCHARGE, ADMIN_FEE_VN, SGN_PEAK_FEE...

    @Column(nullable = false, length = 150)
    private String name; // Thuế Giá trị gia tăng (VAT), Phụ phí nhiên liệu bay...

    @Column(nullable = false, length = 40)
    private String category = "TAX"; 
    // TAX (Thuế nhà nước), AIRPORT_FEE (Phụ phí sân bay đặc thù), 
    // SYSTEM_SURCHARGE (Phụ thu quản trị hệ thống), FUEL_SURCHARGE (Phụ phí nhiên liệu),
    // ANCILLARY_FEE (Phí dịch vụ cộng thêm)

    @Column(nullable = false, length = 30)
    private String calculationType = "FIXED_AMOUNT"; // PERCENTAGE (% trên giá vé), FIXED_AMOUNT (Số tiền cố định VND)

    @Column(nullable = false)
    private Double amountValue = 0.0; // Ví dụ: 8.0 (%) hoặc 250000.0 (VND)

    @Column(nullable = false, length = 30)
    private String routeDirection = "BOTH"; // DEPARTURE (Sân bay đi), ARRIVAL (Sân bay đến), BOTH (Toàn chặng)

    @Column(nullable = false)
    private Double childDiscountPercent = 0.0; // % giảm cho trẻ em (VD: 50% cho phí sân bay, 0% cho phụ thu)

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "airport_id")
    private Airport airport; // Null = Áp dụng mọi sân bay; Có giá trị = Áp dụng riêng cho sân bay này

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "airline_id")
    private Airline airline; // Null = Áp dụng mọi hãng bay; Có giá trị = Áp dụng riêng cho hãng bay này

    @Column(nullable = false)
    private Boolean mandatory = true; // true = Bắt buộc tính vào vé; false = Tùy chọn dịch vụ

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE"; // ACTIVE, INACTIVE

    @Column(length = 500)
    private String description;

    public TaxFeeConfig(String code, String name, String category, String calculationType,
                        Double amountValue, String routeDirection, Double childDiscountPercent,
                        Airport airport, Airline airline, Boolean mandatory, String status, String description) {
        this.code = code;
        this.name = name;
        this.category = category;
        this.calculationType = calculationType;
        this.amountValue = amountValue;
        this.routeDirection = routeDirection;
        this.childDiscountPercent = childDiscountPercent;
        this.airport = airport;
        this.airline = airline;
        this.mandatory = mandatory;
        this.status = status;
        this.description = description;
    }

    public String getCategoryLabel() {
        return switch (category != null ? category : "") {
            case "TAX" -> "Thuế Nhà Nước (VAT/Thuế bay)";
            case "AIRPORT_FEE" -> "Chi Phí & Phụ Phí Sân Bay";
            case "SYSTEM_SURCHARGE" -> "Phụ Thu Quản Trị Hệ Thống";
            case "FUEL_SURCHARGE" -> "Phụ Phí Nhiên Liệu Bay (YQ)";
            case "ANCILLARY_FEE" -> "Phí Dịch Vụ & Hành Lý";
            default -> category;
        };
    }
}
