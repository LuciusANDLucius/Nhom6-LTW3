package com.example.bookingservice.controller;

import com.example.bookingservice.dto.BookingDTO;
import com.example.bookingservice.dto.BookingRequest;
import com.example.bookingservice.dto.ExchangeOptionsResponse;
import com.example.bookingservice.dto.ExchangeRequest;
import com.example.bookingservice.dto.PaymentRequest;
import com.example.bookingservice.dto.PriceBreakdown;
import com.example.bookingservice.service.BookingService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

// X-User-Id và X-User-Role do Gateway gắn vào sau khi kiểm tra JWT
@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private final BookingService service;

    public BookingController(BookingService service) {
        this.service = service;
    }

    @GetMapping
    public List<BookingDTO> getAll(@RequestHeader("X-User-Role") String role) {
        return service.getAll(role);
    }

    // Báo giá chi tiết do sàn tính: giá vé sàn + phí dịch vụ/quản trị + phí sân bay + thuế VAT + dịch vụ thêm
    @PostMapping("/quote")
    public PriceBreakdown quote(@RequestBody BookingRequest request) {
        return service.quote(request);
    }

    // Bước 1: Tạo đơn giữ chỗ 10 phút (PENDING_PAYMENT)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookingDTO create(@RequestHeader("X-User-Id") Long userId, @RequestBody BookingRequest request) {
        return service.create(userId, request);
    }

    // Bước 2: Thanh toán trong 10 phút giữ chỗ -> CONFIRMED + chốt ghế BOOKED + đồng bộ check-in hãng
    @PostMapping("/{id}/pay")
    public BookingDTO pay(@PathVariable Long id,
                          @RequestHeader("X-User-Id") Long userId,
                          @RequestHeader("X-User-Role") String role,
                          @RequestBody(required = false) PaymentRequest request) {
        return service.pay(id, userId, role, request);
    }

    // Xem chính sách và danh sách chuyến bay thay thế cùng tuyến vào ngày khác cho đơn bị hãng hủy
    @GetMapping("/{id}/exchange-options")
    public ExchangeOptionsResponse exchangeOptions(
            @PathVariable Long id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestHeader("X-User-Id") Long userId,
            @RequestHeader("X-User-Role") String role) {
        return service.getExchangeOptions(id, userId, role, date);
    }

    // Thực hiện đổi vé miễn phí sang chuyến bay ngày khác cùng tuyến khi chuyến bị hãng hủy
    @PostMapping("/{id}/exchange")
    public BookingDTO exchange(@PathVariable Long id,
                               @RequestHeader("X-User-Id") Long userId,
                               @RequestHeader("X-User-Role") String role,
                               @RequestBody ExchangeRequest request) {
        return service.exchange(id, userId, role, request);
    }

    @GetMapping("/{id}")
    public BookingDTO getById(@PathVariable Long id,
                              @RequestHeader("X-User-Id") Long userId,
                              @RequestHeader("X-User-Role") String role) {
        return service.getById(id, userId, role);
    }

    @GetMapping("/code/{code}")
    public BookingDTO getByCode(@PathVariable String code,
                                @RequestHeader("X-User-Id") Long userId,
                                @RequestHeader("X-User-Role") String role) {
        return service.getByCode(code, userId, role);
    }

    @GetMapping("/user/{targetUserId}")
    public List<BookingDTO> getByUser(@PathVariable Long targetUserId,
                                      @RequestHeader("X-User-Id") Long userId,
                                      @RequestHeader("X-User-Role") String role) {
        return service.getByUserId(targetUserId, userId, role);
    }

    @PutMapping("/{id}/cancel")
    public BookingDTO cancel(@PathVariable Long id,
                             @RequestHeader("X-User-Id") Long userId,
                             @RequestHeader("X-User-Role") String role,
                             @RequestBody(required = false) Map<String, String> body) {
        String reason = body == null ? null : body.get("reason");
        return service.cancel(id, userId, role, reason);
    }

    // Duyệt hoàn tiền cho đơn REFUND_PENDING hoặc CANCELLED_BY_AIRLINE (chỉ ADMIN)
    @PostMapping("/{id}/approve-refund")
    public BookingDTO approveRefund(@PathVariable Long id,
                                    @RequestHeader("X-User-Role") String role,
                                    @RequestBody(required = false) Map<String, String> body) {
        String ref = body == null ? null : body.get("refundReference");
        return service.approveRefund(id, role, ref);
    }
}
