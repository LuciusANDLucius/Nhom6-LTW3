package com.example.flightservice.controller;

import com.example.flightservice.dto.FlightDTO;
import com.example.flightservice.dto.SeatHoldResponse;
import com.example.flightservice.model.Flight;
import com.example.flightservice.model.Seat;
import com.example.flightservice.service.FlightService;
import com.example.flightservice.service.FlightSyncService;
import com.example.flightservice.service.SeatHoldService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/flights")
public class FlightController {
    private final FlightService service;
    private final SeatHoldService seatHoldService;
    private final FlightSyncService syncService;

    public FlightController(FlightService service, SeatHoldService seatHoldService, FlightSyncService syncService) {
        this.service = service;
        this.seatHoldService = seatHoldService;
        this.syncService = syncService;
    }

    @GetMapping
    public List<FlightDTO> getAll() {
        return service.getAllDto();
    }

    // Tìm chuyến theo tuyến và ngày: /api/flights/search?from=SGN&to=HAN&date=2027-01-15
    @GetMapping("/search")
    public List<FlightDTO> search(@RequestParam String from,
                                  @RequestParam String to,
                                  @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        syncService.ensureDateSynced(date);
        return service.search(from, to, date);
    }

    // Tìm chuyến theo tuyến trong khoảng ngày (tối đa 14 ngày): phục vụ gợi ý chuyến ngày khác khi đổi vé bị hủy
    @GetMapping("/search-range")
    public List<FlightDTO> searchRange(@RequestParam String from,
                                       @RequestParam String to,
                                       @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
                                       @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo) {
        LocalDate end = dateTo.isAfter(dateFrom.plusDays(14)) ? dateFrom.plusDays(14) : dateTo;
        for (LocalDate d = dateFrom; !d.isAfter(end); d = d.plusDays(1)) {
            syncService.ensureDateSynced(d);
        }
        return service.searchRange(from, to, dateFrom, end);
    }

    @GetMapping("/{id}")
    public FlightDTO getById(@PathVariable Long id) {
        return service.getDtoById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Flight create(@RequestBody Flight flight) {
        return service.create(flight);
    }

    @PutMapping("/{id}")
    public Flight update(@PathVariable Long id, @RequestBody Flight flight) {
        return service.update(id, flight);
    }

    @PatchMapping("/{id}/status")
    public Flight updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.updateStatus(id, body.get("status"));
    }

    // Sàn quyết định giá bán riêng cho từng chuyến (chỉ ADMIN sàn, được Gateway cho phép)
    @PatchMapping("/{id}/price")
    public FlightDTO updatePlatformPrice(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Object raw = body == null ? null : body.get("platformPrice");
        java.math.BigDecimal customPrice = null;
        if (raw != null && !raw.toString().isBlank()) {
            customPrice = new java.math.BigDecimal(raw.toString().trim());
        }
        return service.updatePlatformPrice(id, customPrice);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/{id}/seats")
    public List<Seat> getSeats(@PathVariable Long id) {
        return service.getSeatsByFlightId(id);
    }

    @PatchMapping("/seats/{seatId}/status")
    public Seat updateSeatStatus(@PathVariable Long seatId, @RequestBody Map<String, String> body) {
        return service.updateSeatStatus(seatId, body.get("status"));
    }

    // Giữ ghế 10 phút chờ thanh toán; trả về thông tin ghế kèm holdExpiresAt & holdRemainingSeconds
    @PostMapping("/seats/{seatId}/hold")
    public SeatHoldResponse holdSeat(@PathVariable Long seatId, @RequestHeader("X-User-Id") Long userId) {
        return seatHoldService.hold(seatId, userId);
    }

    // Kiểm tra trạng thái giữ ghế 10 phút hiện tại (ai đang giữ, còn bao nhiêu giây)
    @GetMapping("/seats/{seatId}/hold")
    public SeatHoldResponse getSeatHold(@PathVariable Long seatId,
                                        @RequestHeader(value = "X-User-Id", required = false) Long userId) {
        return seatHoldService.getHoldStatus(seatId, userId);
    }

    @DeleteMapping("/seats/{seatId}/hold")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void releaseSeat(@PathVariable Long seatId, @RequestHeader("X-User-Id") Long userId) {
        seatHoldService.release(seatId, userId);
    }

    // Kéo lịch bay từ airline-api ngay (chỉ ADMIN, do Gateway chặn các POST /api/flights/**)
    @PostMapping("/sync")
    public FlightSyncService.SyncResult sync() {
        return syncService.sync();
    }

    // Kết quả lần đồng bộ gần nhất và trạng thái Circuit Breaker
    @GetMapping("/sync/status")
    public Map<String, Object> syncStatus() {
        Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("circuitBreaker", syncService.circuitState());
        result.put("lastSync", syncService.lastResult());
        return result;
    }
}
