package com.example.bookingservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

// Gọi flight-service qua Eureka (tên service), không cần biết địa chỉ cụ thể
@FeignClient(name = "flight-service")
public interface FlightClient {

    @GetMapping("/api/flights/{id}")
    FlightInfo getFlight(@PathVariable("id") Long id);

    @GetMapping("/api/flights/search")
    List<FlightInfo> searchFlights(@RequestParam("from") String from,
                                   @RequestParam("to") String to,
                                   @RequestParam("date") String date);

    @GetMapping("/api/flights/search-range")
    List<FlightInfo> searchFlightsRange(@RequestParam("from") String from,
                                        @RequestParam("to") String to,
                                        @RequestParam("dateFrom") String dateFrom,
                                        @RequestParam("dateTo") String dateTo);

    @GetMapping("/api/flights/{id}/seats")
    List<SeatInfo> getSeats(@PathVariable("id") Long id);

    @PatchMapping("/api/flights/seats/{seatId}/status")
    SeatInfo updateSeatStatus(@PathVariable("seatId") Long seatId, @RequestBody Map<String, String> body);

    // Giữ ghế 10 phút trong Redis; trả 409 nếu người khác đang giữ
    @PostMapping("/api/flights/seats/{seatId}/hold")
    SeatInfo holdSeat(@PathVariable("seatId") Long seatId, @RequestHeader("X-User-Id") Long userId);

    // Kiểm tra trạng thái giữ ghế hiện tại trong Redis (ai giữ, còn bao nhiêu giây)
    @GetMapping("/api/flights/seats/{seatId}/hold")
    SeatInfo getSeatHold(@PathVariable("seatId") Long seatId, @RequestHeader("X-User-Id") Long userId);

    // Nhả ghế đang giữ (khi hủy đơn hoặc quá 10 phút chưa thanh toán)
    @DeleteMapping("/api/flights/seats/{seatId}/hold")
    void releaseSeat(@PathVariable("seatId") Long seatId, @RequestHeader("X-User-Id") Long userId);

    // Lấy biểu phí dịch vụ, phí sân bay và thuế VAT do sàn cấu hình
    @GetMapping("/api/pricing/policy")
    PricingPolicyInfo getPricingPolicy();
}
