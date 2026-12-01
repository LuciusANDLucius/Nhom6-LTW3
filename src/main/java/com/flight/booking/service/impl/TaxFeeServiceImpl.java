package com.flight.booking.service.impl;

import com.flight.booking.dto.FareBreakdownDTO;
import com.flight.booking.dto.FareBreakdownDTO.FeeLineItem;
import com.flight.booking.entity.Airline;
import com.flight.booking.entity.Airport;
import com.flight.booking.entity.Flight;
import com.flight.booking.entity.FlightSeatClass;
import com.flight.booking.entity.TaxFeeConfig;
import com.flight.booking.repository.FlightRepository;
import com.flight.booking.repository.FlightSeatClassRepository;
import com.flight.booking.repository.TaxFeeConfigRepository;
import com.flight.booking.service.TaxFeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TaxFeeServiceImpl implements TaxFeeService {

    private final TaxFeeConfigRepository taxFeeConfigRepository;
    private final FlightRepository flightRepository;
    private final FlightSeatClassRepository seatClassRepository;

    @Override
    @Transactional(readOnly = true)
    public List<TaxFeeConfig> getAllTaxFeeConfigs() {
        return taxFeeConfigRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TaxFeeConfig> getActiveTaxFeeConfigs() {
        return taxFeeConfigRepository.findByStatus("ACTIVE");
    }

    @Override
    @Transactional(readOnly = true)
    public TaxFeeConfig getTaxFeeConfigById(Long id) {
        return taxFeeConfigRepository.findById(id).orElse(null);
    }

    @Override
    public TaxFeeConfig saveTaxFeeConfig(TaxFeeConfig config) {
        TaxFeeConfig saved = taxFeeConfigRepository.save(config);
        recalculateAllFlightsPricing();
        return saved;
    }

    @Override
    public TaxFeeConfig toggleStatus(Long id) {
        TaxFeeConfig config = taxFeeConfigRepository.findById(id).orElse(null);
        if (config != null) {
            config.setStatus("ACTIVE".equalsIgnoreCase(config.getStatus()) ? "INACTIVE" : "ACTIVE");
            TaxFeeConfig saved = taxFeeConfigRepository.save(config);
            recalculateAllFlightsPricing();
            return saved;
        }
        return null;
    }

    @Override
    public void deleteTaxFeeConfig(Long id) {
        taxFeeConfigRepository.deleteById(id);
        recalculateAllFlightsPricing();
    }

    @Override
    @Transactional(readOnly = true)
    public FareBreakdownDTO calculateFlightFare(Flight flight, String seatClass, String passengerType) {
        if (flight == null) return new FareBreakdownDTO();
        return calculateFareBreakdown(
                flight.getBasePrice(),
                flight.getDepartureAirport(),
                flight.getArrivalAirport(),
                flight.getAirline(),
                seatClass != null ? seatClass : "ECONOMY",
                passengerType != null ? passengerType : "ADULT"
        );
    }

    @Override
    @Transactional(readOnly = true)
    public FareBreakdownDTO calculateFareBreakdown(Double basePrice, Airport departureAirport,
                                                   Airport arrivalAirport, Airline airline,
                                                   String seatClass, String passengerType) {
        double rawBase = (basePrice != null && basePrice > 0) ? basePrice : 1500000.0;
        String sClass = (seatClass != null) ? seatClass.toUpperCase() : "ECONOMY";
        String pType = (passengerType != null) ? passengerType.toUpperCase() : "ADULT";

        // 1. Hệ số hạng ghế
        double classMultiplier = "BUSINESS".equals(sClass) ? 2.2 : ("FIRST".equals(sClass) ? 3.0 : 1.0);
        // 2. Hệ số đối tượng hành khách
        double passengerFareRatio = switch (pType) {
            case "CHILD" -> 0.75;  // Trẻ em 2-12 tuổi: 75% giá vé
            case "INFANT" -> 0.10; // Em bé dưới 2 tuổi: 10% giá vé
            default -> 1.0;        // Người lớn: 100%
        };

        double adjustedBaseFare = Math.round(rawBase * classMultiplier * passengerFareRatio);
        List<FeeLineItem> items = new ArrayList<>();

        items.add(new FeeLineItem(
                "BASE_FARE",
                "Giá vé cơ bản (" + sClass + " - " + pType + ")",
                "Giá Vé Gốc",
                "Hệ số hạng ghế x" + classMultiplier + ", tỷ lệ hành khách " + (int)(passengerFareRatio * 100) + "%",
                adjustedBaseFare
        ));

        // 3. Tính chi phí tại Sân bay Khởi hành (Đi)
        double depPsc = 0.0;
        double depSec = 0.0;
        double depInfraGround = 0.0;
        if (departureAirport != null && !"INFANT".equals(pType)) {
            double childAirportFactor = "CHILD".equals(pType) ? 0.5 : 1.0; // Trẻ em giảm 50% phí PSC & an ninh sân bay
            depPsc = Math.round((departureAirport.getPassengerServiceFee() != null ? departureAirport.getPassengerServiceFee() : 0.0) * childAirportFactor);
            depSec = Math.round((departureAirport.getSecurityScreeningFee() != null ? departureAirport.getSecurityScreeningFee() : 0.0) * childAirportFactor);
            double infra = departureAirport.getInfrastructureFee() != null ? departureAirport.getInfrastructureFee() : 0.0;
            double ground = departureAirport.getGroundServiceFee() != null ? departureAirport.getGroundServiceFee() : 0.0;
            depInfraGround = Math.round((infra + ground) * childAirportFactor);

            items.add(new FeeLineItem(
                    "PSC_" + departureAirport.getCode(),
                    "Phí phục vụ hành khách sân bay đi (" + departureAirport.getCode() + ")",
                    "Chi Phí Sân Bay Đi",
                    departureAirport.getName() + " (" + departureAirport.getAirportGroupLabel() + ")",
                    depPsc
            ));
            items.add(new FeeLineItem(
                    "SEC_" + departureAirport.getCode(),
                    "Phí soi chiếu an ninh hành khách & hành lý (" + departureAirport.getCode() + ")",
                    "Chi Phí Sân Bay Đi",
                    "An ninh soi chiếu tại " + departureAirport.getName(),
                    depSec
            ));
            items.add(new FeeLineItem(
                    "INFRA_DEP_" + departureAirport.getCode(),
                    "Phí hạ tầng & khai thác mặt đất sân bay đi (" + departureAirport.getCode() + ")",
                    "Chi Phí Sân Bay Đi",
                    "Hạ tầng cất cánh & dịch vụ nhà ga " + departureAirport.getCode(),
                    depInfraGround
            ));
        }
        double depAirportTotal = depPsc + depSec + depInfraGround;

        // 4. Tính chi phí tại Sân bay Hạ cánh (Đến)
        double arrInfraGround = 0.0;
        if (arrivalAirport != null && !"INFANT".equals(pType)) {
            double childAirportFactor = "CHILD".equals(pType) ? 0.5 : 1.0;
            double infra = arrivalAirport.getInfrastructureFee() != null ? arrivalAirport.getInfrastructureFee() : 0.0;
            double ground = arrivalAirport.getGroundServiceFee() != null ? arrivalAirport.getGroundServiceFee() : 0.0;
            arrInfraGround = Math.round((infra + ground) * childAirportFactor);

            items.add(new FeeLineItem(
                    "INFRA_ARR_" + arrivalAirport.getCode(),
                    "Phí điều hành hạ cánh & mặt đất sân bay đến (" + arrivalAirport.getCode() + ")",
                    "Chi Phí Sân Bay Đến",
                    arrivalAirport.getName() + " (" + arrivalAirport.getAirportGroupLabel() + ")",
                    arrInfraGround
            ));
        }

        // 5. Duyệt các cấu hình trong bảng TaxFeeConfig (Active & Mandatory)
        List<TaxFeeConfig> activeConfigs = taxFeeConfigRepository.findByStatus("ACTIVE");
        double specificAirportSurcharge = 0.0;
        double totalSurcharges = 0.0;
        double vatPercent = 0.0;
        double totalTaxAmount = 0.0;

        for (TaxFeeConfig cfg : activeConfigs) {
            if (cfg.getMandatory() == null || !cfg.getMandatory()) {
                continue; // Bỏ qua các dịch vụ mua thêm không bắt buộc
            }
            if ("INFANT".equals(pType) && !"TAX".equals(cfg.getCategory())) {
                continue; // Em bé dưới 2 tuổi miễn phụ phí sân bay & hệ thống
            }

            // Kiểm tra điều kiện khớp Sân bay (nếu cấu hình gắn với 1 sân bay cụ thể)
            if (cfg.getAirport() != null) {
                Long cfgAirportId = cfg.getAirport().getId();
                boolean matchDep = departureAirport != null && cfgAirportId.equals(departureAirport.getId())
                        && ("DEPARTURE".equalsIgnoreCase(cfg.getRouteDirection()) || "BOTH".equalsIgnoreCase(cfg.getRouteDirection()));
                boolean matchArr = arrivalAirport != null && cfgAirportId.equals(arrivalAirport.getId())
                        && ("ARRIVAL".equalsIgnoreCase(cfg.getRouteDirection()) || "BOTH".equalsIgnoreCase(cfg.getRouteDirection()));
                if (!matchDep && !matchArr) {
                    continue;
                }
            }

            // Kiểm tra điều kiện khớp Hãng hàng không (nếu cấu hình gắn với 1 hãng cụ thể)
            if (cfg.getAirline() != null) {
                if (airline == null || !cfg.getAirline().getId().equals(airline.getId())) {
                    continue;
                }
            }

            // Bỏ qua TAX ở vòng đầu để gom tính thuế VAT sau khi đã có tổng Base Fare + Surcharges
            if ("TAX".equalsIgnoreCase(cfg.getCategory())) {
                continue;
            }

            double discountFactor = 1.0;
            if ("CHILD".equals(pType) && cfg.getChildDiscountPercent() != null && cfg.getChildDiscountPercent() > 0) {
                discountFactor = Math.max(0.0, (100.0 - cfg.getChildDiscountPercent()) / 100.0);
            }

            double rawFee = "PERCENTAGE".equalsIgnoreCase(cfg.getCalculationType())
                    ? (adjustedBaseFare * (cfg.getAmountValue() / 100.0))
                    : cfg.getAmountValue();
            double calculatedFee = Math.round(rawFee * discountFactor);

            if ("AIRPORT_FEE".equalsIgnoreCase(cfg.getCategory())) {
                specificAirportSurcharge += calculatedFee;
            } else {
                totalSurcharges += calculatedFee;
            }

            items.add(new FeeLineItem(
                    cfg.getCode(),
                    cfg.getName(),
                    cfg.getCategoryLabel(),
                    cfg.getDescription() != null ? cfg.getDescription() : "Cấu hình hệ thống",
                    calculatedFee
            ));
        }

        // 6. Tính Thuế Nhà Nước (VAT...) trên (Giá vé gốc + Phụ thu hãng & nhiên liệu)
        double taxableAmount = adjustedBaseFare + totalSurcharges;
        for (TaxFeeConfig cfg : activeConfigs) {
            if (cfg.getMandatory() == null || !cfg.getMandatory()) continue;
            if (!"TAX".equalsIgnoreCase(cfg.getCategory())) continue;

            if ("PERCENTAGE".equalsIgnoreCase(cfg.getCalculationType())) {
                vatPercent += cfg.getAmountValue();
                double taxVal = Math.round(taxableAmount * (cfg.getAmountValue() / 100.0));
                totalTaxAmount += taxVal;
                items.add(new FeeLineItem(
                        cfg.getCode(),
                        cfg.getName() + " (" + cfg.getAmountValue() + "%)",
                        "Thuế Nhà Nước",
                        "Tính " + cfg.getAmountValue() + "% trên (Giá vé cơ bản + Phụ phí hãng)",
                        taxVal
                ));
            } else {
                double taxVal = Math.round(cfg.getAmountValue());
                totalTaxAmount += taxVal;
                items.add(new FeeLineItem(
                        cfg.getCode(),
                        cfg.getName(),
                        "Thuế Nhà Nước",
                        cfg.getDescription() != null ? cfg.getDescription() : "Thuế cố định",
                        taxVal
                ));
            }
        }

        double totalAirportFees = depAirportTotal + arrInfraGround + specificAirportSurcharge;
        double totalFinalPrice = adjustedBaseFare + totalAirportFees + totalSurcharges + totalTaxAmount;

        return FareBreakdownDTO.builder()
                .departureAirportCode(departureAirport != null ? departureAirport.getCode() : "N/A")
                .departureAirportName(departureAirport != null ? departureAirport.getName() : "Chưa chọn")
                .arrivalAirportCode(arrivalAirport != null ? arrivalAirport.getCode() : "N/A")
                .arrivalAirportName(arrivalAirport != null ? arrivalAirport.getName() : "Chưa chọn")
                .airlineName(airline != null ? airline.getName() : "Tất cả hãng bay")
                .seatClass(sClass)
                .passengerType(pType)
                .rawBasePrice(rawBase)
                .seatAdjustedBaseFare(adjustedBaseFare)
                .departurePscFee(depPsc)
                .departureSecurityFee(depSec)
                .departureInfraGroundFee(depInfraGround)
                .departureAirportTotal(depAirportTotal)
                .arrivalInfraGroundFee(arrInfraGround)
                .specificAirportSurcharge(specificAirportSurcharge)
                .totalAirportFees(totalAirportFees)
                .totalSurcharges(totalSurcharges)
                .vatPercent(vatPercent)
                .totalTaxAmount(totalTaxAmount)
                .totalFinalPrice(totalFinalPrice)
                .lineItems(items)
                .build();
    }

    @Override
    public void recalculateAllFlightsPricing() {
        List<Flight> flights = flightRepository.findAll();
        for (Flight flight : flights) {
            FareBreakdownDTO breakdown = calculateFlightFare(flight, "ECONOMY", "ADULT");
            flight.setAirportFeeAmount(breakdown.getTotalAirportFees());
            flight.setSurchargeAmount(breakdown.getTotalSurcharges());
            flight.setTaxAmount(breakdown.getTotalTaxAmount());
            flight.setTotalEstimatedPrice(breakdown.getTotalFinalPrice());
            flightRepository.save(flight);

            // Cập nhật lại giá hạng ghế tương ứng
            List<FlightSeatClass> seatClasses = seatClassRepository.findByFlightId(flight.getId());
            for (FlightSeatClass sc : seatClasses) {
                FareBreakdownDTO scBreakdown = calculateFlightFare(flight, sc.getSeatClass(), "ADULT");
                sc.setPrice(scBreakdown.getTotalFinalPrice());
                seatClassRepository.save(sc);
            }
        }
    }
}
