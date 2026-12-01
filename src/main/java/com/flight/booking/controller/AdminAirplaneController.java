package com.flight.booking.controller;

import com.flight.booking.entity.Airplane;
import com.flight.booking.service.AirplaneService;
import com.flight.booking.service.AirlineService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin/airplanes")
@RequiredArgsConstructor
public class AdminAirplaneController {

    private final AirplaneService airplaneService;
    private final AirlineService airlineService;

    @GetMapping
    public String list(Model model) {
        model.addAttribute("airplanes", airplaneService.getAllAirplanes());
        model.addAttribute("activeMenu", "airplanes");
        return "admin/airplanes/list";
    }

    @GetMapping("/create")
    public String createForm(Model model) {
        model.addAttribute("airplane", new Airplane());
        model.addAttribute("airlines", airlineService.getAllAirlines());
        model.addAttribute("activeMenu", "airplanes");
        return "admin/airplanes/form";
    }

    @PostMapping("/save")
    public String save(@ModelAttribute("airplane") Airplane airplane, RedirectAttributes ra) {
        airplaneService.saveAirplane(airplane);
        ra.addFlashAttribute("successMessage", "Lưu thông tin máy bay thành công!");
        return "redirect:/admin/airplanes";
    }

    @GetMapping("/edit/{id}")
    public String editForm(@PathVariable("id") Long id, Model model, RedirectAttributes ra) {
        Airplane airplane = airplaneService.getAirplaneById(id);
        if (airplane == null) {
            ra.addFlashAttribute("errorMessage", "Không tìm thấy máy bay!");
            return "redirect:/admin/airplanes";
        }
        model.addAttribute("airplane", airplane);
        model.addAttribute("airlines", airlineService.getAllAirlines());
        model.addAttribute("activeMenu", "airplanes");
        return "admin/airplanes/form";
    }

    @GetMapping("/delete/{id}")
    public String delete(@PathVariable("id") Long id, RedirectAttributes ra) {
        try {
            airplaneService.deleteAirplane(id);
            ra.addFlashAttribute("successMessage", "Xóa máy bay thành công!");
        } catch (Exception e) {
            ra.addFlashAttribute("errorMessage", "Không thể xóa máy bay do đang có chuyến bay sử dụng!");
        }
        return "redirect:/admin/airplanes";
    }
}

