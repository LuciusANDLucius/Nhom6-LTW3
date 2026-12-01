package com.flight.booking.controller;

import com.flight.booking.entity.Airline;
import com.flight.booking.service.AirlineService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin/airlines")
@RequiredArgsConstructor
public class AdminAirlineController {

    private final AirlineService airlineService;

    @GetMapping
    public String list(Model model) {
        model.addAttribute("airlines", airlineService.getAllAirlines());
        model.addAttribute("activeMenu", "airlines");
        return "admin/airlines/list";
    }

    @GetMapping("/create")
    public String createForm(Model model) {
        model.addAttribute("airline", new Airline());
        model.addAttribute("activeMenu", "airlines");
        return "admin/airlines/form";
    }

    @PostMapping("/save")
    public String save(@ModelAttribute("airline") Airline airline, RedirectAttributes ra) {
        airlineService.saveAirline(airline);
        ra.addFlashAttribute("successMessage", "Lưu thông tin hãng bay thành công!");
        return "redirect:/admin/airlines";
    }

    @GetMapping("/edit/{id}")
    public String editForm(@PathVariable("id") Long id, Model model, RedirectAttributes ra) {
        Airline airline = airlineService.getAirlineById(id);
        if (airline == null) {
            ra.addFlashAttribute("errorMessage", "Không tìm thấy hãng bay!");
            return "redirect:/admin/airlines";
        }
        model.addAttribute("airline", airline);
        model.addAttribute("activeMenu", "airlines");
        return "admin/airlines/form";
    }

    @GetMapping("/delete/{id}")
    public String delete(@PathVariable("id") Long id, RedirectAttributes ra) {
        try {
            airlineService.deleteAirline(id);
            ra.addFlashAttribute("successMessage", "Xóa hãng bay thành công!");
        } catch (Exception e) {
            ra.addFlashAttribute("errorMessage", "Không thể xóa hãng bay do đang có máy bay hoặc chuyến bay liên kết!");
        }
        return "redirect:/admin/airlines";
    }
}

