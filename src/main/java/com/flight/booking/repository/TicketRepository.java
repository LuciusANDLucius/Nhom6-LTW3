package com.flight.booking.repository;

import com.flight.booking.entity.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, Long> {
    List<Ticket> findByBookingId(Long bookingId);
    long countByTicketStatus(String ticketStatus);
    void deleteByFlightId(Long flightId);
}

