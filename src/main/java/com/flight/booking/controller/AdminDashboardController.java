package com.flight.booking.controller;

import com.flight.booking.dto.DashboardDTO;
import com.flight.booking.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminDashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/dashboard")
    public String dashboard(Model model) {
        DashboardDTO data = dashboardService.getDashboardData();
        model.addAttribute("stats", data);
        model.addAttribute("activeMenu", "dashboard");
        return "admin/dashboard";
    }
}

