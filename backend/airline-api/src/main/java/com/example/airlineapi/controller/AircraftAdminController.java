package com.example.airlineapi.controller;

import com.example.airlineapi.config.WebConfig;
import com.example.airlineapi.dto.AircraftDTO;
import com.example.airlineapi.dto.AircraftMaintenanceDTO;
import com.example.airlineapi.dto.AircraftRequest;
import com.example.airlineapi.dto.MaintenanceRequest;
import com.example.airlineapi.service.AircraftFleetService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * API quản trị đội tàu bay & lịch bảo dưỡng (thuộc hệ thống Hãng bay).
 * Phân quyền tại WebConfig:
 * - GET: AIRLINE_ADMIN, FLIGHT_OPERATOR, CHECKIN_STAFF
 * - POST/PUT tàu bay: chỉ AIRLINE_ADMIN
 * - PATCH trạng thái tàu bay & bảo dưỡng: AIRLINE_ADMIN hoặc FLIGHT_OPERATOR
 */
@RestController
@RequestMapping("/v1/admin/aircraft")
public class AircraftAdminController {
    private final AircraftFleetService fleetService;

    public AircraftAdminController(AircraftFleetService fleetService) {
        this.fleetService = fleetService;
    }

    private String actorOf(HttpServletRequest request) {
        Object a = request.getAttribute(WebConfig.ACTOR_ATTRIBUTE);
        return a != null ? a.toString() : request.getHeader("X-Admin-Actor");
    }

    @GetMapping
    public List<AircraftDTO> listAll() {
        return fleetService.listAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AircraftDTO create(@RequestBody AircraftRequest request, HttpServletRequest http) {
        return fleetService.create(request, actorOf(http));
    }

    @PutMapping("/{code}")
    public AircraftDTO update(@PathVariable String code,
                              @RequestBody AircraftRequest request,
                              HttpServletRequest http) {
        return fleetService.update(code, request, actorOf(http));
    }

    @PatchMapping("/{code}/status")
    public AircraftDTO changeStatus(@PathVariable String code,
                                    @RequestBody Map<String, String> body,
                                    HttpServletRequest http) {
        String status = body == null ? null : body.get("status");
        String note = body == null ? null : body.get("note");
        return fleetService.changeStatus(code, status, note, actorOf(http));
    }

    @GetMapping("/maintenance")
    public List<AircraftMaintenanceDTO> listUpcomingMaintenance() {
        return fleetService.listUpcomingMaintenance();
    }

    @GetMapping("/{code}/maintenance")
    public List<AircraftMaintenanceDTO> listMaintenance(@PathVariable String code) {
        return fleetService.listMaintenance(code);
    }

    @PostMapping("/{code}/maintenance")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> addMaintenance(@PathVariable String code,
                                              @RequestBody MaintenanceRequest request,
                                              HttpServletRequest http) {
        return fleetService.addMaintenance(code, request, actorOf(http));
    }

    @DeleteMapping("/maintenance/{id}")
    public Map<String, Object> deleteMaintenance(@PathVariable Long id, HttpServletRequest http) {
        return fleetService.deleteMaintenance(id, actorOf(http));
    }
}
