package com.flight.booking.service.impl;

import com.flight.booking.dto.DashboardDTO;
import com.flight.booking.repository.*;
import com.flight.booking.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardServiceImpl implements DashboardService {

    private final FlightRepository flightRepository;
    private final BookingRepository bookingRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    @Override
    public DashboardDTO getDashboardData() {
        long totalFlights = flightRepository.count();
        long totalBookings = bookingRepository.count();
        long totalTickets = ticketRepository.count();
        long totalUsers = userRepository.count();
        Double revenue = bookingRepository.sumTotalRevenue();
        long pending = bookingRepository.countByPaymentStatus("PENDING");
        long paid = bookingRepository.countByPaymentStatus("PAID");

        return DashboardDTO.builder()
                .totalFlights(totalFlights)
                .totalBookings(totalBookings)
                .totalTickets(totalTickets)
                .totalUsers(totalUsers)
                .totalRevenue(revenue != null ? revenue : 0.0)
                .pendingBookings(pending)
                .paidBookings(paid)
                .recentBookings(bookingRepository.findTop10ByOrderByBookingDateDesc())
                .upcomingFlights(flightRepository.findTop5ByOrderByDepartureTimeAsc())
                .build();
    }
}

