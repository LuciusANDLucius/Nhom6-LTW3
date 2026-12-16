package com.example.airlineapi.controller;

import com.example.airlineapi.config.WebConfig;
import com.example.airlineapi.dto.CheckInRequest;
import com.example.airlineapi.dto.CheckInTicketDTO;
import com.example.airlineapi.dto.FlightCloseResponse;
import com.example.airlineapi.service.CheckInService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * API quản lý Check-in & DCS tại quầy của HÃNG BAY.
 * Phân quyền tại WebConfig: chỉ AIRLINE_ADMIN hoặc CHECKIN_STAFF (giới hạn theo stationCode sân bay công tác).
 */
@RestController
@RequestMapping("/v1/admin/checkins")
public class AdminCheckInController {
    private final CheckInService checkInService;

    public AdminCheckInController(CheckInService checkInService) {
        this.checkInService = checkInService;
    }

    private String actorOf(HttpServletRequest request) {
        Object a = request.getAttribute(WebConfig.ACTOR_ATTRIBUTE);
        return a != null ? a.toString() : request.getHeader("X-Admin-Actor");
    }

    private String roleOf(HttpServletRequest request) {
        Object r = request.getAttribute(WebConfig.ROLE_ATTRIBUTE);
        return r != null ? r.toString() : null;
    }

    private String stationOf(HttpServletRequest request) {
        Object s = request.getAttribute(WebConfig.STATION_ATTRIBUTE);
        return s != null ? s.toString() : "ALL";
    }

    // Xem danh sách hành khách check-in theo chuyến bay hoặc mã đặt chỗ
    @GetMapping
    public List<CheckInTicketDTO> list(
            @RequestParam(required = false) String flightNumber,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String bookingCode,
            HttpServletRequest http) {
        return checkInService.listForStaff(flightNumber, date, bookingCode, roleOf(http), stationOf(http));
    }

    // Nhân viên quầy làm thủ tục check-in cho khách (kèm cân hành lý, tính quá cước, Bag Tag, SSR, chọn/đổi ghế)
    @PostMapping("/counter")
    public List<CheckInTicketDTO> counterCheckIn(@RequestBody CheckInRequest request, HttpServletRequest http) {
        return checkInService.counterCheckIn(request, actorOf(http), roleOf(http), stationOf(http));
    }

    // Đổi ghế cho hành khách ngay tại quầy check-in
    @PostMapping("/{id}/change-seat")
    public CheckInTicketDTO changeSeat(@PathVariable Long id,
                                       @RequestBody Map<String, String> body,
                                       HttpServletRequest http) {
        String seatNumber = body == null ? null : body.get("seatNumber");
        return checkInService.changeSeatAtCounter(id, seatNumber, actorOf(http), roleOf(http), stationOf(http));
    }

    // Xác nhận hành khách đã lên máy bay (BOARDED) theo ID
    @PostMapping("/{id}/board")
    public CheckInTicketDTO markBoarded(@PathVariable Long id, HttpServletRequest http) {
        return checkInService.markBoarded(id, actorOf(http), roleOf(http), stationOf(http));
    }

    // Quét / nhập nhanh mã Boarding Pass để xác nhận lên máy bay trong 1 bước
    @PostMapping("/board-by-code")
    public CheckInTicketDTO boardByCode(@RequestBody Map<String, String> body, HttpServletRequest http) {
        String code = body == null ? null : body.get("boardingPassCode");
        return checkInService.boardByCode(code, actorOf(http), roleOf(http), stationOf(http));
    }

    // Xác nhận đã bốc dỡ hành lý cho khách No-show (an ninh hàng không PPBM)
    @PostMapping("/offload-baggage/{id}")
    public CheckInTicketDTO offloadBaggage(@PathVariable Long id, HttpServletRequest http) {
        return checkInService.offloadBaggage(id, actorOf(http), roleOf(http), stationOf(http));
    }

    // Xem trạng thái chốt chuyến & Final Passenger Manifest
    @GetMapping("/manifest")
    public FlightCloseResponse manifest(
            @RequestParam String flightNumber,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            HttpServletRequest http) {
        return checkInService.getFlightManifest(flightNumber, date, roleOf(http), stationOf(http));
    }

    // Chốt chuyến (Flight Close) với kiểm tra an ninh bốc dỡ hành lý No-show (PPBM)
    @PostMapping("/close-flight")
    public FlightCloseResponse closeFlight(
            @RequestParam String flightNumber,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            HttpServletRequest http) {
        return checkInService.closeFlight(flightNumber, date, actorOf(http), roleOf(http), stationOf(http));
    }

    // Hủy check-in trước khi lên máy bay
    @PostMapping("/{id}/cancel")
    public CheckInTicketDTO cancelCheckIn(@PathVariable Long id, HttpServletRequest http) {
        return checkInService.cancelCheckIn(id, actorOf(http), roleOf(http), stationOf(http));
    }
}
