package com.example.airlineapi.controller;

import com.example.airlineapi.config.WebConfig;
import com.example.airlineapi.dto.AdminFlightResponse;
import com.example.airlineapi.dto.AirlineDashboardResponse;
import com.example.airlineapi.dto.AirlineSeatDTO;
import com.example.airlineapi.dto.AuditEntry;
import com.example.airlineapi.dto.ChaosRequest;
import com.example.airlineapi.dto.CreateFlightRequest;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.dto.OperationUpdateRequest;
import com.example.airlineapi.dto.StatusRequest;
import com.example.airlineapi.dto.UpdateFlightRequest;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.messaging.AirlineEventPublisher;
import com.example.airlineapi.service.AirlineDashboardService;
import com.example.airlineapi.service.AirlineSeatService;
import com.example.airlineapi.service.AuditLogService;
import com.example.airlineapi.service.ChaosService;
import com.example.airlineapi.service.FlightCatalogService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;

// Chỉ dành cho nội bộ hãng bay (và admin sàn khi được cấp khóa nội bộ): phân quyền rõ vai trò ở WebConfig.
// - GET /dashboard, GET /flights: AIRLINE_ADMIN, FLIGHT_OPERATOR, CHECKIN_STAFF
// - POST/PUT/PATCH /flights/**: AIRLINE_ADMIN, FLIGHT_OPERATOR
// - GET /audit: AIRLINE_ADMIN, FLIGHT_OPERATOR
// - /chaos: chỉ AIRLINE_ADMIN
@RestController
@RequestMapping("/v1/admin")
public class AdminController {
    private final FlightCatalogService catalog;
    private final AirlineDashboardService dashboardService;
    private final AirlineSeatService seatService;
    private final ChaosService chaos;
    private final AuditLogService audit;
    private final AirlineEventPublisher eventPublisher;

    public AdminController(FlightCatalogService catalog, AirlineDashboardService dashboardService,
                           AirlineSeatService seatService, ChaosService chaos, AuditLogService audit,
                           AirlineEventPublisher eventPublisher) {
        this.catalog = catalog;
        this.dashboardService = dashboardService;
        this.seatService = seatService;
        this.chaos = chaos;
        this.audit = audit;
        this.eventPublisher = eventPublisher;
    }

    // Tổng quan Dashboard hãng bay theo ngày & tháng
    @GetMapping("/dashboard")
    public AirlineDashboardResponse dashboard(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String month) {
        YearMonth ym = null;
        if (month != null && !month.isBlank()) {
            try {
                ym = YearMonth.parse(month.trim());
            } catch (RuntimeException e) {
                throw new BadRequestException("Định dạng tháng không hợp lệ, cần YYYY-MM");
            }
        }
        return dashboardService.build(date, ym);
    }

    // Người thao tác: email trong JWT; nếu gọi bằng khóa nội bộ thì lấy từ header X-Admin-Actor (có thể trống)
    private String actorOf(HttpServletRequest request) {
        Object fromJwt = request.getAttribute(WebConfig.ACTOR_ATTRIBUTE);
        return fromJwt != null ? fromJwt.toString() : request.getHeader("X-Admin-Actor");
    }

    // Danh sách chuyến theo ngày (mặc định hôm nay), trạng thái, tuyến, máy bay, tiến trình khai thác
    @GetMapping("/flights")
    public List<FlightData> listFlights(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String aircraftCode,
            @RequestParam(required = false) String operationPhase) {
        return catalog.listForAdmin(date, status, from, to, aircraftCode, operationPhase);
    }

    // Tạo chuyến bay mới, rồi phát sự kiện flight.upserted để flight-service cập nhật ngay
    @PostMapping("/flights")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminFlightResponse createFlight(@RequestBody CreateFlightRequest request, HttpServletRequest http) {
        FlightData created = catalog.createFlight(request);
        audit.record(actorOf(http), "CREATE_FLIGHT", created.flightId(),
                created.from() + "->" + created.to() + " (" + created.aircraftCode() + ") lúc "
                        + created.departureTime() + ", giá " + created.baseFare());
        String warning = eventPublisher.publishFlightUpserted(created);
        return AdminFlightResponse.of(created, warning);
    }

    // Sửa giờ bay, giá cơ bản và máy bay/cổng: luôn phát flight.upserted; nếu đổi giờ cất cánh thì phát thêm sự kiện đổi giờ.
    @PutMapping("/flights/{flightNumber}")
    public AdminFlightResponse updateFlight(@PathVariable String flightNumber,
                                            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                            @RequestBody UpdateFlightRequest request,
                                            HttpServletRequest http) {
        String num = flightNumber.trim().toUpperCase();
        FlightData before = catalog.find(num, date);
        FlightData updated = catalog.updateFlight(num, date, request);
        audit.record(actorOf(http), "UPDATE_FLIGHT", updated.flightId(),
                "Giờ đi " + updated.departureTime() + ", giờ đến " + updated.arrivalTime()
                        + ", giá " + updated.baseFare() + ", máy bay " + updated.aircraftCode());
        String warning = eventPublisher.publishFlightUpserted(updated);
        if (!updated.departureTime().equals(before.departureTime())) {
            String timeWarning = eventPublisher.publishStatusChanged(updated, date, before.status());
            if (warning == null) {
                warning = timeWarning;
            }
        }
        return AdminFlightResponse.of(updated, warning);
    }

    // Hoãn / hủy / khôi phục chuyến. Sau khi đổi thành công thì phát sự kiện sang RabbitMQ.
    @PostMapping("/flights/{flightNumber}/status")
    public AdminFlightResponse changeStatus(@PathVariable String flightNumber,
                                            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                            @RequestBody StatusRequest request,
                                            HttpServletRequest http) {
        String num = flightNumber.trim().toUpperCase();
        String oldStatus = catalog.find(num, date).status();
        FlightData changed = catalog.changeStatus(num, date, request);
        audit.record(actorOf(http), "CHANGE_STATUS", changed.flightId(),
                "Trạng thái " + oldStatus + " -> " + changed.status()
                        + (changed.delayMinutes() > 0 ? " (trễ " + changed.delayMinutes() + "p)" : "")
                        + (changed.statusReason() != null ? " (" + changed.statusReason() + ")" : ""));
        String warning = eventPublisher.publishStatusChanged(changed, date, oldStatus);
        return AdminFlightResponse.of(changed, warning);
    }

    // Cập nhật tiến trình đang khai thác bay (đang nạp nhiên liệu, lên máy bay, chuẩn bị cất cánh, đang khởi hành, đang bay, đã hạ cánh)
    @RequestMapping(value = "/flights/{flightNumber}/operation", method = {RequestMethod.PATCH, RequestMethod.POST})
    public AdminFlightResponse updateOperation(@PathVariable String flightNumber,
                                               @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                               @RequestBody OperationUpdateRequest request,
                                               HttpServletRequest http) {
        String num = flightNumber.trim().toUpperCase();
        FlightData updated = catalog.updateOperationPhase(num, date, request);
        audit.record(actorOf(http), "UPDATE_OPERATION", updated.flightId(),
                "Tiến trình -> " + updated.operationPhase() + " (" + updated.operationPhaseLabel() + ")"
                        + (updated.gate() != null ? ", cổng " + updated.gate() : "")
                        + (updated.operationNote() != null ? " - " + updated.operationNote() : ""));
        String warning = eventPublisher.publishFlightUpserted(updated);
        return AdminFlightResponse.of(updated, warning);
    }

    // Xem sơ đồ ghế của chuyến bay (cả 3 vai trò đều xem được)
    @GetMapping("/flights/{flightNumber}/seats")
    public List<AirlineSeatDTO> listSeats(
            @PathVariable String flightNumber,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return seatService.getSeats(flightNumber, date);
    }

    // Thay đổi trạng thái ghế (chỉ AIRLINE_ADMIN / FLIGHT_OPERATOR) và đồng bộ sang Sàn qua RabbitMQ
    @PatchMapping("/flights/{flightNumber}/seats/{seatNumber}/status")
    public Map<String, Object> updateSeatStatus(
            @PathVariable String flightNumber,
            @PathVariable String seatNumber,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestBody Map<String, String> body,
            HttpServletRequest http) {
        String status = body == null ? null : body.get("status");
        return seatService.updateSeatStatus(flightNumber, date, seatNumber, status, actorOf(http));
    }

    // Nhật ký thao tác admin gần nhất (tối đa 200 dòng)
    @GetMapping("/audit")
    public List<AuditEntry> auditLogs() {
        return audit.recent();
    }

    @GetMapping("/chaos")
    public ChaosRequest chaosStatus() {
        return chaos.current();
    }

    // Bật/tắt giả lập sự cố: {"enabled":true,"latencyMs":3000,"errorRate":0.3}
    @PostMapping("/chaos")
    public ChaosRequest chaosConfigure(@RequestBody ChaosRequest request, HttpServletRequest http) {
        try {
            chaos.configure(request);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException(e.getMessage());
        }
        ChaosRequest current = chaos.current();
        audit.record(actorOf(http), "CONFIGURE_CHAOS", "chaos",
                "enabled=" + current.isEnabled() + ", latencyMs=" + current.getLatencyMs()
                        + ", errorRate=" + current.getErrorRate());
        return current;
    }
}
