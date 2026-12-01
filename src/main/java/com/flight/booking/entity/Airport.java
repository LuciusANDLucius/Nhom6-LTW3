package com.flight.booking.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "airports")
@Getter
@Setter
@NoArgsConstructor
public class Airport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 10)
    private String code; // SGN, HAN, DAD...

    @Column(nullable = false, length = 150)
    private String name; // Sân bay Quốc tế Tân Sơn Nhất

    @Column(nullable = false, length = 100)
    private String city; // TP. Hồ Chí Minh

    @Column(length = 50)
    private String country = "Việt Nam";

    @Column(length = 20)
    private String airportGroup = "GROUP_A"; // GROUP_A (Quốc tế trọng điểm), GROUP_B (Nội địa chính), GROUP_C (Địa phương)

    // --- Cấu hình chi phí & lệ phí tại từng sân bay (VND / hành khách) ---
    private Double passengerServiceFee = 100000.0; // Phí phục vụ hành khách (PSC / Thuế sân bay)

    private Double securityScreeningFee = 20000.0; // Phí soi chiếu an ninh hành khách & hành lý

    private Double infrastructureFee = 50000.0; // Phí dịch vụ hạ tầng & điều hành bay (cất/hạ cánh)

    private Double groundServiceFee = 30000.0; // Chi phí dịch vụ mặt đất & khai thác nhà ga

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE";

    public Airport(String code, String name, String city, String country, String status) {
        this.code = code;
        this.name = name;
        this.city = city;
        this.country = country;
        this.status = status;
    }

    public Airport(String code, String name, String city, String country, String airportGroup,
                   Double passengerServiceFee, Double securityScreeningFee,
                   Double infrastructureFee, Double groundServiceFee, String status) {
        this.code = code;
        this.name = name;
        this.city = city;
        this.country = country;
        this.airportGroup = airportGroup;
        this.passengerServiceFee = passengerServiceFee;
        this.securityScreeningFee = securityScreeningFee;
        this.infrastructureFee = infrastructureFee;
        this.groundServiceFee = groundServiceFee;
        this.status = status;
    }

    /**
     * Tổng chi phí sân bay thu trên mỗi hành khách khởi hành (đi) từ sân bay này
     */
    public double getTotalDepartureFee() {
        double psc = passengerServiceFee != null ? passengerServiceFee : 0.0;
        double sec = securityScreeningFee != null ? securityScreeningFee : 0.0;
        double infra = infrastructureFee != null ? infrastructureFee : 0.0;
        double ground = groundServiceFee != null ? groundServiceFee : 0.0;
        return psc + sec + infra + ground;
    }

    /**
     * Chi phí điều hành hạ tầng & mặt đất phân bổ khi hạ cánh (đến) tại sân bay này
     */
    public double getTotalArrivalFee() {
        double infra = infrastructureFee != null ? infrastructureFee : 0.0;
        double ground = groundServiceFee != null ? groundServiceFee : 0.0;
        return infra + ground;
    }

    public String getAirportGroupLabel() {
        if ("GROUP_A".equalsIgnoreCase(airportGroup)) {
            return "Nhóm A - Quốc tế trọng điểm";
        } else if ("GROUP_B".equalsIgnoreCase(airportGroup)) {
            return "Nhóm B - Nội địa chính";
        } else {
            return "Nhóm C - Địa phương";
        }
    }
}
