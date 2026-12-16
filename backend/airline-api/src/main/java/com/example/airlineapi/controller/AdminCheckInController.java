package com.example.airlineapi.controller;

import com.example.airlineapi.config.WebConfig;
import com.example.airlineapi.dto.CheckInRequest;
import com.example.airlineapi.dto.CheckInTicketDTO;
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

/**
 * API quản lý Check-in tại quầy của HÃNG BAY.
 * Phân quyền tại WebConfig: chỉ AIRLINE_ADMIN hoặc CHECKIN_STAFF được truy cập.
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

    // Xem danh sách hành khách check-in theo chuyến bay hoặc mã đặt chỗ
    @GetMapping
    public List<CheckInTicketDTO> list(
            @RequestParam(required = false) String flightNumber,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String bookingCode) {
        return checkInService.listForStaff(flightNumber, date, bookingCode);
    }

    // Nhân viên quầy làm thủ tục check-in cho khách (kèm số kiện hành lý ký gửi)
    @PostMapping("/counter")
    public List<CheckInTicketDTO> counterCheckIn(@RequestBody CheckInRequest request, HttpServletRequest http) {
        return checkInService.counterCheckIn(request, actorOf(http));
    }

    // Xác nhận hành khách đã lên máy bay (BOARDED)
    @PostMapping("/{id}/board")
    public CheckInTicketDTO markBoarded(@PathVariable Long id, HttpServletRequest http) {
        return checkInService.markBoarded(id, actorOf(http));
    }

    // Hủy check-in trước khi lên máy bay
    @PostMapping("/{id}/cancel")
    public CheckInTicketDTO cancelCheckIn(@PathVariable Long id, HttpServletRequest http) {
        return checkInService.cancelCheckIn(id, actorOf(http));
    }
}
