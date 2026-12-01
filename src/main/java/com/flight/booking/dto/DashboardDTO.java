package com.flight.booking.dto;

import com.flight.booking.entity.Booking;
import com.flight.booking.entity.Flight;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import java.util.List;

@Getter
@Setter
@Builder
public class DashboardDTO {
    private long totalFlights;
    private long totalBookings;
    private long totalTickets;
    private long totalUsers;
    private double totalRevenue;
    private long pendingBookings;
    private long paidBookings;
    private List<Booking> recentBookings;
    private List<Flight> upcomingFlights;
}

