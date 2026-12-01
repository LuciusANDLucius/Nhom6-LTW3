package com.flight.booking.controller;

import com.flight.booking.dto.FareBreakdownDTO;
import com.flight.booking.entity.Flight;
import com.flight.booking.service.AirlineService;
import com.flight.booking.service.AirplaneService;
import com.flight.booking.service.AirportService;
import com.flight.booking.service.FlightService;
import com.flight.booking.service.TaxFeeService;
import lombok.RequiredArgsConstructor;
import com.flight.booking.service.impl.GoogleFlightsSyncServiceImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin/flights")
@RequiredArgsConstructor
public class AdminFlightController {

    private final FlightService flightService;
    private final AirlineService airlineService;
    private final AirportService airportService;
    private final AirplaneService airplaneService;
    private final TaxFeeService taxFeeService;

    @Autowired
    private GoogleFlightsSyncServiceImpl googleFlightsSyncService;

    @PostMapping("/sync-google-flights")
    public String syncGoogleFlights(@RequestParam String departureId,
                                    @RequestParam String arrivalId,
                                    @RequestParam String date,
                                    RedirectAttributes redirectAttributes) {
        int syncedCount = googleFlightsSyncService.syncFlights(departureId, arrivalId, date);
        if (syncedCount > 0) {
            redirectAttributes.addFlashAttribute("successMessage", "Đồng bộ thành công " + syncedCount + " chuyến bay từ Google Flights!");
        } else if (syncedCount == 0) {
            redirectAttributes.addFlashAttribute("errorMessage", "Đồng bộ hoàn tất nhưng không tìm thấy chuyến bay nào phù hợp (hoặc lỗi dữ liệu trả về).");
        } else {
            redirectAttributes.addFlashAttribute("errorMessage", "Đồng bộ thất bại (lỗi -1). Vui lòng kiểm tra SerpApi Key trong log console!");
        }
        return "redirect:/admin/flights";
    }

    @GetMapping
    public String list(Model model) {
        model.addAttribute("flights", flightService.getAllFlights());
        model.addAttribute("activeMenu", "flights");
        model.addAttribute("pageTitle", "Quản Lý Chuyến Bay & Biểu Giá");
        return "admin/flights/list";
    }

    @GetMapping("/create")
    public String createForm(Model model) {
        model.addAttribute("flight", new Flight());
        model.addAttribute("airlines", airlineService.getAllAirlines());
        model.addAttribute("airports", airportService.getAllAirports());
        model.addAttribute("airplanes", airplaneService.getAllAirplanes());
        model.addAttribute("activeMenu", "flights");
        return "admin/flights/form";
    }

    @PostMapping("/save")
    public String save(@ModelAttribute("flight") Flight flight, RedirectAttributes ra) {
        if (flight.getDepartureAirport() != null && flight.getArrivalAirport() != null &&
            flight.getDepartureAirport().getId().equals(flight.getArrivalAirport().getId())) {
            ra.addFlashAttribute("errorMessage", "Sân bay cất cánh và hạ cánh không được trùng nhau!");
            return "redirect:/admin/flights/create";
        }
        flightService.saveFlight(flight);
        ra.addFlashAttribute("successMessage", "Lưu thông tin chuyến bay & tự động tính toán thuế, chi phí sân bay thành công!");
        return "redirect:/admin/flights";
    }

    @GetMapping("/edit/{id}")
    public String editForm(@PathVariable("id") Long id, Model model, RedirectAttributes ra) {
        Flight flight = flightService.getFlightById(id);
        if (flight == null) {
            ra.addFlashAttribute("errorMessage", "Không tìm thấy chuyến bay!");
            return "redirect:/admin/flights";
        }
        model.addAttribute("flight", flight);
        model.addAttribute("airlines", airlineService.getAllAirlines());
        model.addAttribute("airports", airportService.getAllAirports());
        model.addAttribute("airplanes", airplaneService.getAllAirplanes());
        model.addAttribute("activeMenu", "flights");
        return "admin/flights/form";
    }

    @GetMapping("/pricing/{id}")
    public String flightPricingDetail(@PathVariable("id") Long id, Model model, RedirectAttributes ra) {
        Flight flight = flightService.getFlightById(id);
        if (flight == null) {
            ra.addFlashAttribute("errorMessage", "Không tìm thấy chuyến bay!");
            return "redirect:/admin/flights";
        }
        FareBreakdownDTO ecoAdult = taxFeeService.calculateFlightFare(flight, "ECONOMY", "ADULT");
        FareBreakdownDTO ecoChild = taxFeeService.calculateFlightFare(flight, "ECONOMY", "CHILD");
        FareBreakdownDTO busAdult = taxFeeService.calculateFlightFare(flight, "BUSINESS", "ADULT");

        model.addAttribute("flight", flight);
        model.addAttribute("ecoAdult", ecoAdult);
        model.addAttribute("ecoChild", ecoChild);
        model.addAttribute("busAdult", busAdult);
        model.addAttribute("activeMenu", "flights");
        model.addAttribute("pageTitle", "Chi Tiết Giá Thuế & Phí Sân Bay - Chuyến Bay " + flight.getFlightNumber());
        return "admin/flights/pricing";
    }

    @GetMapping("/status/{id}")
    public String updateStatus(@PathVariable("id") Long id,
                               @RequestParam("status") String status,
                               RedirectAttributes ra) {
        flightService.updateFlightStatus(id, status);
        ra.addFlashAttribute("successMessage", "Cập nhật trạng thái chuyến bay thành công!");
        return "redirect:/admin/flights";
    }

    @GetMapping("/delete/{id}")
    public String delete(@PathVariable("id") Long id, RedirectAttributes ra) {
        try {
            flightService.deleteFlight(id);
            ra.addFlashAttribute("successMessage", "Xóa chuyến bay thành công!");
        } catch (Exception e) {
            ra.addFlashAttribute("errorMessage", "Không thể xóa chuyến bay do đã có vé được bán!");
        }
        return "redirect:/admin/flights";
    }
}
