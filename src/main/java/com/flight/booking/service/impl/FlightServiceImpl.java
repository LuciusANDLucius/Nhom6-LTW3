package com.flight.booking.service.impl;

import com.flight.booking.dto.FareBreakdownDTO;
import com.flight.booking.entity.Flight;
import com.flight.booking.entity.FlightSeatClass;
import com.flight.booking.repository.FlightRepository;
import com.flight.booking.repository.FlightSeatClassRepository;
import com.flight.booking.repository.TicketRepository;
import com.flight.booking.service.FlightService;
import com.flight.booking.service.TaxFeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class FlightServiceImpl implements FlightService {

    private final FlightRepository flightRepository;
    private final FlightSeatClassRepository seatClassRepository;
    private final TicketRepository ticketRepository;
    private final TaxFeeService taxFeeService;

    @Override
    @Transactional(readOnly = true)
    public List<Flight> getAllFlights() {
        return flightRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Flight getFlightById(Long id) {
        return flightRepository.findById(id).orElse(null);
    }

    @Override
    public Flight saveFlight(Flight flight) {
        boolean isNew = (flight.getId() == null);

        // Tính toán tự động Chi phí sân bay (đi + đến), Phụ phí hãng/nhiên liệu, Thuế VAT và Tổng giá vé trọn gói
        FareBreakdownDTO ecoBreakdown = taxFeeService.calculateFlightFare(flight, "ECONOMY", "ADULT");
        flight.setAirportFeeAmount(ecoBreakdown.getTotalAirportFees());
        flight.setSurchargeAmount(ecoBreakdown.getTotalSurcharges());
        flight.setTaxAmount(ecoBreakdown.getTotalTaxAmount());
        flight.setTotalEstimatedPrice(ecoBreakdown.getTotalFinalPrice());

        Flight saved = flightRepository.save(flight);

        FareBreakdownDTO busBreakdown = taxFeeService.calculateFlightFare(saved, "BUSINESS", "ADULT");

        if (isNew && (saved.getSeatClasses() == null || saved.getSeatClasses().isEmpty())) {
            int total = (flight.getAirplane() != null && flight.getAirplane().getTotalSeats() != null)
                    ? flight.getAirplane().getTotalSeats() : 180;
            int businessSeats = (int) (total * 0.15);
            int economySeats = total - businessSeats;

            FlightSeatClass eco = new FlightSeatClass(saved, "ECONOMY", ecoBreakdown.getTotalFinalPrice(), economySeats, economySeats);
            FlightSeatClass bus = new FlightSeatClass(saved, "BUSINESS", busBreakdown.getTotalFinalPrice(), businessSeats, businessSeats);
            seatClassRepository.save(eco);
            seatClassRepository.save(bus);
        } else {
            List<FlightSeatClass> existingClasses = seatClassRepository.findByFlightId(saved.getId());
            for (FlightSeatClass sc : existingClasses) {
                if ("BUSINESS".equalsIgnoreCase(sc.getSeatClass())) {
                    sc.setPrice(busBreakdown.getTotalFinalPrice());
                } else {
                    sc.setPrice(ecoBreakdown.getTotalFinalPrice());
                }
                seatClassRepository.save(sc);
            }
        }
        return saved;
    }

    @Override
    public void updateFlightStatus(Long id, String status) {
        flightRepository.findById(id).ifPresent(f -> {
            f.setStatus(status);
            flightRepository.save(f);
        });
    }

    @Override
    public void deleteFlight(Long id) {
        // Xóa các vé liên quan trước (tránh vi phạm FK)
        ticketRepository.deleteByFlightId(id);
        // Xóa các hạng ghế liên quan trước (tránh vi phạm FK)
        seatClassRepository.deleteByFlightId(id);
        flightRepository.deleteById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Flight> getUpcomingFlights() {
        return flightRepository.findTop5ByOrderByDepartureTimeAsc();
    }
}
