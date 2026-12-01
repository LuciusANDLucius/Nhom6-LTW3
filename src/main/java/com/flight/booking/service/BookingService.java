package com.flight.booking.service;

import com.flight.booking.entity.Booking;
import com.flight.booking.entity.Ticket;
import java.util.List;

public interface BookingService {
    List<Booking> getAllBookings();
    Booking getBookingById(Long id);
    Booking updateBookingStatus(Long id, String paymentStatus);
    void deleteBooking(Long id);
    List<Ticket> getTicketsByBookingId(Long bookingId);
}

