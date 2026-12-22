package com.example.airlineapi.repository;

import com.example.airlineapi.model.TicketSyncMarker;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketSyncMarkerRepository extends JpaRepository<TicketSyncMarker, String> {
}
