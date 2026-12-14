package com.example.airlineapi.dto;

import java.util.List;

// Kết quả tra cứu làm thủ tục trực tuyến tại hãng (GET/POST /v1/checkin/lookup)
public record CheckInLookupResponse(
        String bookingCode,
        boolean onlineCheckInEligible,
        String eligibilityMessage,
        FlightData flight,
        List<CheckInTicketDTO> passengers) {
}
