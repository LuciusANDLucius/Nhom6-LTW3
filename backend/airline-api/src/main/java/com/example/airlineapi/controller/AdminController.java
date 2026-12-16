package com.example.airlineapi.controller;

import com.example.airlineapi.config.WebConfig;
import com.example.airlineapi.dto.AdminFlightResponse;
import com.example.airlineapi.dto.AirlineDashboardResponse;
import com.example.airlineapi.dto.AirlineSeatDTO;
import com.example.airlineapi.dto.AuditEntry;
import com.example.airlineapi.dto.BatchCreateFlightRequest;
import com.example.airlineapi.dto.BatchCreateFlightResponse;
import com.example.airlineapi.dto.ChaosRequest;
import com.example.airlineapi.dto.CreateFlightRequest;
import com.example.airlineapi.dto.FlightData;
import com.example.airlineapi.dto.OperationUpdateRequest;
import com.example.airlineapi.dto.StatusRequest;
import com.example.airlineapi.dto.SwapAircraftRequest;
import com.example.airlineapi.dto.UpdateFlightRequest;
import com.example.airlineapi.exception.BadRequestException;
import com.example.airlineapi.messaging.AirlineEventPublisher;
import com.example.airlineapi.model.FlightRecord;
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
// - POST/PUT/PATCH/DELETE /flights/**: AIRLINE_ADMIN, FLIGHT_OPERATOR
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

    // Danh sách chuyến theo ngày (mặc định hôm nay), trạng thái, tuyến, máy bay, tiến trình, trạng thái phát hành
    @GetMapping("/flights")
    public List<FlightData> listFlights(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String aircraftCode,
            @RequestParam(required = false) String operationPhase,
            @RequestParam(required = false) String publishStatus) {
        return catalog.listForAdmin(date, status, from, to, aircraftCode, operationPhase, publishStatus);
    }

    // Tạo chuyến bay mới: nếu PUBLISHED thì phát sự kiện flight.upserted sang Sàn; nếu DRAFT thì giữ nội bộ
    @PostMapping("/flights")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminFlightResponse createFlight(@RequestBody CreateFlightRequest request, HttpServletRequest http) {
        FlightData created = catalog.createFlight(request);
        boolean isDraft = FlightRecord.PUBLISH_DRAFT.equalsIgnoreCase(created.publishStatus());
        audit.record(actorOf(http), "CREATE_FLIGHT", created.flightId(),
                "[" + created.publishStatus() + "] " + created.from() + "->" + created.to()
                        + " (" + created.aircraftCode() + ") lúc "
                        + created.departureTime() + ", giá " + created.baseFare());
        String warning = isDraft ? null : eventPublisher.publishFlightUpserted(created);
        return AdminFlightResponse.of(created, warning);
    }

    // Tạo lịch bay định kỳ hàng loạt theo khoảng ngày và thứ trong tuần
    @PostMapping("/flights/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public BatchCreateFlightResponse batchCreateFlights(@RequestBody BatchCreateFlightRequest request,
                                                        HttpServletRequest http) {
        FlightCatalogService.BatchCreateResult res = catalog.batchCreateFlights(request);
        boolean isPublished = FlightRecord.PUBLISH_PUBLISHED.equalsIgnoreCase(res.publishStatus());
        String warning = null;
        if (isPublished) {
            for (FlightData f : res.flights()) {
                String w = eventPublisher.publishFlightUpserted(f);
                if (warning == null && w != null) {
                    warning = w;
                }
            }
        }
        String sampleTarget = request.getFlightNumber() != null
                ? request.getFlightNumber().trim().toUpperCase()
                : "BATCH";
        audit.record(actorOf(http), "BATCH_CREATE_FLIGHTS", sampleTarget,
                "Tạo hàng loạt [" + res.publishStatus() + "] " + res.flights().size() + "/" + res.totalRequested()
                        + " chuyến (" + request.getDateFrom() + " → " + request.getDateTo() + "), bỏ qua "
                        + res.conflicts().size() + " ngày xung đột");
        return new BatchCreateFlightResponse(
                res.totalRequested(),
                res.flights().size(),
                res.conflicts().size(),
                res.publishStatus(),
                res.flights(),
                res.conflicts(),
                warning);
    }

    // Phát hành chuyến nháp (DRAFT -> PUBLISHED) và đẩy sang Sàn qua RabbitMQ
    @PostMapping("/flights/{flightNumber}/publish")
    public AdminFlightResponse publishFlight(@PathVariable String flightNumber,
                                             @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                             HttpServletRequest http) {
        FlightData published = catalog.publishFlight(flightNumber.trim().toUpperCase(), date);
        audit.record(actorOf(http), "PUBLISH_FLIGHT", published.flightId(),
                "Phát hành chuyến nháp lên Sàn: " + published.from() + "->" + published.to()
                        + " (" + published.aircraftCode() + ")");
        String warning = eventPublisher.publishFlightUpserted(published);
        return AdminFlightResponse.of(published, warning);
    }

    // Xóa chuyến nháp (CHỈ cho phép DRAFT; từ chối chuyến PUBLISHED)
    @DeleteMapping("/flights/{flightNumber}")
    public Map<String, Object> deleteDraftFlight(@PathVariable String flightNumber,
                                                 @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                                 HttpServletRequest http) {
        FlightData deleted = catalog.deleteDraftFlight(flightNumber.trim().toUpperCase(), date);
        audit.record(actorOf(http), "DELETE_DRAFT", deleted.flightId(),
                "Xóa lịch bay nháp " + deleted.flightId() + " (" + deleted.from() + "->" + deleted.to() + ")");
        return Map.of("deleted", true, "flightId", deleted.flightId());
    }

    // Sửa giờ bay, giá cơ bản và máy bay/cổng: phát flight.upserted nếu đã PUBLISHED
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
        String warning = null;
        if (!FlightRecord.PUBLISH_DRAFT.equalsIgnoreCase(updated.publishStatus())) {
            warning = eventPublisher.publishFlightUpserted(updated);
            if (!updated.departureTime().equals(before.departureTime())) {
                String timeWarning = eventPublisher.publishStatusChanged(updated, date, before.status());
                if (warning == null) {
                    warning = timeWarning;
                }
            }
        }
        return AdminFlightResponse.of(updated, warning);
    }

    // Đổi tàu bay khẩn cấp (Aircraft Swap) khi tàu cũ gặp AOG / bảo dưỡng / trễ quay đầu
    @PatchMapping("/flights/{flightNumber}/swap-aircraft")
    public AdminFlightResponse swapAircraft(@PathVariable String flightNumber,
                                            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                            @RequestBody SwapAircraftRequest request,
                                            HttpServletRequest http) {
        String num = flightNumber.trim().toUpperCase();
        FlightCatalogService.SwapAircraftResult res = catalog.swapAircraft(num, date, request);
        FlightData updated = res.flight();
        audit.record(actorOf(http), "SWAP_AIRCRAFT", updated.flightId(),
                "Đổi tàu bay " + res.oldAircraftCode() + " -> " + updated.aircraftCode()
                        + (request.getReason() != null && !request.getReason().isBlank()
                        ? " (" + request.getReason().trim() + ")" : ""));
        String warning = FlightRecord.PUBLISH_DRAFT.equalsIgnoreCase(updated.publishStatus())
                ? null
                : eventPublisher.publishFlightUpserted(updated);
        return AdminFlightResponse.of(updated, warning);
    }

    // Hoãn / hủy / khôi phục chuyến (hỗ trợ phát hiện & dời dây chuyền Rotational Delay)
    @PostMapping("/flights/{flightNumber}/status")
    public AdminFlightResponse changeStatus(@PathVariable String flightNumber,
                                            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                            @RequestBody StatusRequest request,
                                            HttpServletRequest http) {
        String num = flightNumber.trim().toUpperCase();
        String oldStatus = catalog.find(num, date).status();
        FlightCatalogService.StatusChangeResult result = catalog.changeStatus(num, date, request);
        FlightData changed = result.flight();
        audit.record(actorOf(http), "CHANGE_STATUS", changed.flightId(),
                "Trạng thái " + oldStatus + " -> " + changed.status()
                        + (changed.delayCode() != null ? " [" + changed.delayCode() + "]" : "")
                        + (changed.delayMinutes() > 0 ? " (trễ " + changed.delayMinutes() + "p)" : "")
                        + (changed.statusReason() != null ? " (" + changed.statusReason() + ")" : ""));

        String warning = null;
        if (!FlightRecord.PUBLISH_DRAFT.equalsIgnoreCase(changed.publishStatus())) {
            warning = eventPublisher.publishStatusChanged(changed, date, oldStatus);
        }
        if (result.cascaded()) {
            for (FlightData leg : result.affectedLegs()) {
                audit.record(actorOf(http), "CHANGE_STATUS", leg.flightId(),
                        "Dời dây chuyền [ROTATIONAL] do " + changed.flightNumber() + " -> trễ " + leg.delayMinutes() + "p");
                if (!FlightRecord.PUBLISH_DRAFT.equalsIgnoreCase(leg.publishStatus())) {
                    String w = eventPublisher.publishStatusChanged(leg, date, "SCHEDULED");
                    if (warning == null && w != null) {
                        warning = w;
                    }
                }
            }
        }
        return AdminFlightResponse.of(changed, warning, result.affectedLegs(), result.cascaded());
    }

    // Cập nhật tiến trình đang khai thác bay (tuân thủ state machine tuần tự + tự ghi ATD/ATA)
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
        String warning = FlightRecord.PUBLISH_DRAFT.equalsIgnoreCase(updated.publishStatus())
                ? null
                : eventPublisher.publishFlightUpserted(updated);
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
