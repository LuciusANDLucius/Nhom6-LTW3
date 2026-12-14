package com.example.flightservice.service;

import com.example.flightservice.model.Flight;
import com.example.flightservice.model.Seat;
import com.example.flightservice.repository.SeatRepository;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Ghế dựng sẵn cho các chuyến kịch bản. Đây là TRẠNG THÁI GHẾ (tồn kho của hệ thống bán vé) nên thuộc flight-service,
 * không thuộc airline-api. Chỉ áp dụng khi chuyến vừa được tạo mới, không đụng vào ghế của chuyến cũ.
 *   VV901: chỉ còn đúng 1 ghế trống (10F)  -> kịch bản tranh chấp ghế
 *   VV905: hết ghế thương gia (hàng 1-2)    -> kịch bản chọn hạng vé
 */
@Component
public class ScenarioSeatRules {
    private final SeatRepository seatRepository;

    public ScenarioSeatRules(SeatRepository seatRepository) {
        this.seatRepository = seatRepository;
    }

    public void applyToNewFlight(Flight flight) {
        if ("VV901".equals(flight.getFlightNumber())) {
            markBooked(flight.getId(), seat -> !"10F".equals(seat.getSeatNumber()));
        } else if ("VV905".equals(flight.getFlightNumber())) {
            markBooked(flight.getId(), seat -> "BUSINESS".equals(seat.getSeatClass()));
        }
    }

    private void markBooked(Long flightId, java.util.function.Predicate<Seat> filter) {
        List<Seat> seats = seatRepository.findByFlightId(flightId);
        for (Seat seat : seats) {
            if (filter.test(seat)) {
                seat.setStatus("BOOKED");
            }
        }
        seatRepository.saveAll(seats);
    }
}
