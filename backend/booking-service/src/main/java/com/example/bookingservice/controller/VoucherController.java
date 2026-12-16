package com.example.bookingservice.controller;

import com.example.bookingservice.dto.VoucherRequest;
import com.example.bookingservice.dto.VoucherValidateRequest;
import com.example.bookingservice.dto.VoucherValidateResponse;
import com.example.bookingservice.model.Voucher;
import com.example.bookingservice.service.VoucherService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/vouchers")
public class VoucherController {
    private final VoucherService voucherService;

    public VoucherController(VoucherService voucherService) {
        this.voucherService = voucherService;
    }

    // Công khai: danh sách voucher đang hoạt động để gợi ý cho khách hàng
    @GetMapping("/active")
    public List<Voucher> getActive() {
        return voucherService.getActiveVouchers();
    }

    // Kiểm tra mã voucher và tính số tiền giảm dự kiến (userId có thể null nếu khách chưa đăng nhập)
    @PostMapping("/validate")
    public VoucherValidateResponse validate(
            @RequestHeader(value = "X-User-Id", required = false) Long userId,
            @RequestBody VoucherValidateRequest request) {
        return voucherService.validate(
                request == null ? null : request.getCode(),
                userId,
                request == null ? null : request.getOrderAmount());
    }

    // ADMIN: xem toàn bộ voucher
    @GetMapping
    public List<Voucher> getAll(@RequestHeader("X-User-Role") String role) {
        return voucherService.getAll(role);
    }

    // ADMIN: tạo voucher mới
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Voucher create(@RequestHeader("X-User-Role") String role, @RequestBody VoucherRequest request) {
        return voucherService.create(role, request);
    }

    // ADMIN: cập nhật voucher
    @PutMapping("/{id}")
    public Voucher update(@PathVariable Long id,
                          @RequestHeader("X-User-Role") String role,
                          @RequestBody VoucherRequest request) {
        return voucherService.update(id, role, request);
    }

    // ADMIN: bật / tắt nhanh voucher
    @PatchMapping("/{id}/toggle")
    public Voucher toggle(@PathVariable Long id, @RequestHeader("X-User-Role") String role) {
        return voucherService.toggleActive(id, role);
    }

    // ADMIN: xóa voucher (chỉ khi chưa có lượt sử dụng)
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @RequestHeader("X-User-Role") String role) {
        voucherService.delete(id, role);
    }
}
