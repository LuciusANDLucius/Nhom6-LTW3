package com.flight.booking.service;

import com.flight.booking.dto.FareBreakdownDTO;
import com.flight.booking.entity.Airline;
import com.flight.booking.entity.Airport;
import com.flight.booking.entity.Flight;
import com.flight.booking.entity.TaxFeeConfig;
import java.util.List;

public interface TaxFeeService {
    List<TaxFeeConfig> getAllTaxFeeConfigs();
    List<TaxFeeConfig> getActiveTaxFeeConfigs();
    TaxFeeConfig getTaxFeeConfigById(Long id);
    TaxFeeConfig saveTaxFeeConfig(TaxFeeConfig config);
    TaxFeeConfig toggleStatus(Long id);
    void deleteTaxFeeConfig(Long id);

    /**
     * Tính toán bóc tách đầy đủ Giá vé gốc + Chi phí từng Sân bay (Đi/Đến) + Phụ phí Hãng + Thuế VAT
     */
    FareBreakdownDTO calculateFareBreakdown(Double basePrice, Airport departureAirport,
                                            Airport arrivalAirport, Airline airline,
                                            String seatClass, String passengerType);

    /**
     * Tính toán cho một chuyến bay cụ thể
     */
    FareBreakdownDTO calculateFlightFare(Flight flight, String seatClass, String passengerType);

    /**
     * Đồng bộ lại giá thuế và phí sân bay cho toàn bộ các chuyến bay hiện có khi cấu hình thay đổi
     */
    void recalculateAllFlightsPricing();
}
