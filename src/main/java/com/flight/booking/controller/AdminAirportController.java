package com.flight.booking.controller;

import com.flight.booking.entity.Airport;
import com.flight.booking.service.AirportService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin/airports")
@RequiredArgsConstructor
public class AdminAirportController {

    private final AirportService airportService;

    @GetMapping
    public String list(Model model) {
        model.addAttribute("airports", airportService.getAllAirports());
        model.addAttribute("activeMenu", "airports");
        return "admin/airports/list";
    }

    @GetMapping("/create")
    public String createForm(Model model) {
        model.addAttribute("airport", new Airport());
        model.addAttribute("activeMenu", "airports");
        return "admin/airports/form";
    }

    @PostMapping("/save")
    public String save(@ModelAttribute("airport") Airport airport, RedirectAttributes ra) {
        airportService.saveAirport(airport);
        ra.addFlashAttribute("successMessage", "Lưu thông tin sân bay thành công!");
        return "redirect:/admin/airports";
    }

    @GetMapping("/edit/{id}")
    public String editForm(@PathVariable("id") Long id, Model model, RedirectAttributes ra) {
        Airport airport = airportService.getAirportById(id);
        if (airport == null) {
            ra.addFlashAttribute("errorMessage", "Không tìm thấy sân bay!");
            return "redirect:/admin/airports";
        }
        model.addAttribute("airport", airport);
        model.addAttribute("activeMenu", "airports");
        return "admin/airports/form";
    }

    @GetMapping("/delete/{id}")
    public String delete(@PathVariable("id") Long id, RedirectAttributes ra) {
        try {
            airportService.deleteAirport(id);
            ra.addFlashAttribute("successMessage", "Xóa sân bay thành công!");
        } catch (Exception e) {
            ra.addFlashAttribute("errorMessage", "Không thể xóa sân bay do đang có chuyến bay sử dụng!");
        }
        return "redirect:/admin/airports";
    }
}

