package com.example.bookingservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import java.util.List;
import java.util.Map;

// Gọi airline-api (qua Eureka): hãng là nơi quyết định chốt / nhả ghế
@FeignClient(name = "airline-api")
public interface AirlineSeatClient {

    record ConfirmTicketRequest(String bookingCode, List<String> seatNumbers) {
    }

    @PostMapping("/v1/partner/flights/{flightId}/tickets")
    Map<String, Object> confirm(@PathVariable("flightId") String flightId,
                                @RequestHeader("X-Partner-Key") String partnerKey,
                                @RequestBody ConfirmTicketRequest request);

    @PostMapping("/v1/partner/flights/{flightId}/tickets/{bookingCode}/release")
    Map<String, Object> release(@PathVariable("flightId") String flightId,
                                @PathVariable("bookingCode") String bookingCode,
                                @RequestHeader("X-Partner-Key") String partnerKey);
}
