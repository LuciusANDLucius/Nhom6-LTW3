package com.example.airlineapi.controller;

import com.example.airlineapi.dto.AirlineSeatDTO;
import com.example.airlineapi.service.AirlineSeatService;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * API cho ĐỐI TÁC bán vé (sàn Vi Vu). Ghế thuộc về hãng: sàn chỉ giữ tạm 10 phút phía mình,
 * đến lúc khách thanh toán phải gọi API này để hãng xác nhận chốt ghế; hủy / đổi vé thì gọi nhả ghế.
 * Xác thực bằng header X-Partner-Key (xem WebConfig).
 */
@RestController
@RequestMapping("/v1/partner/flights/{flightId}/tickets")
public class PartnerSeatController {
    private final AirlineSeatService seatService;

    public PartnerSeatController(AirlineSeatService seatService) {
        this.seatService = seatService;
    }

    public record ConfirmTicketRequest(String bookingCode, List<String> seatNumbers) {
    }

    // 200: đã chốt; 409: có ghế đã bán / bị khóa hoặc chuyến đã hủy, đã chốt chuyến, đã khởi hành
    @PostMapping
    public Map<String, Object> confirm(@PathVariable String flightId, @RequestBody ConfirmTicketRequest request) {
        List<AirlineSeatDTO> seats = seatService.confirmTicket(flightId,
                request == null ? null : request.bookingCode(),
                request == null ? null : request.seatNumbers());
        return Map.of("status", "CONFIRMED", "flightId", flightId, "seats", seats);
    }

    @PostMapping("/{bookingCode}/release")
    public Map<String, Object> release(@PathVariable String flightId, @PathVariable String bookingCode) {
        int released = seatService.releaseTicket(flightId, bookingCode);
        return Map.of("status", "RELEASED", "flightId", flightId, "releasedSeats", released);
    }
}
