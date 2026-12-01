package com.flight.booking.controller;

import com.flight.booking.dto.FareBreakdownDTO;
import com.flight.booking.entity.Airline;
import com.flight.booking.entity.Airport;
import com.flight.booking.entity.TaxFeeConfig;
import com.flight.booking.service.AirlineService;
import com.flight.booking.service.AirportService;
import com.flight.booking.service.TaxFeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import java.util.List;

@Controller
@RequestMapping("/admin/tax-fees")
@RequiredArgsConstructor
public class AdminTaxFeeController {

    private final TaxFeeService taxFeeService;
    private final AirportService airportService;
    private final AirlineService airlineService;

    @GetMapping
    public String list(@RequestParam(value = "depAirportId", required = false) Long depAirportId,
                       @RequestParam(value = "arrAirportId", required = false) Long arrAirportId,
                       @RequestParam(value = "airlineId", required = false) Long airlineId,
                       @RequestParam(value = "seatClass", defaultValue = "ECONOMY") String seatClass,
                       @RequestParam(value = "passengerType", defaultValue = "ADULT") String passengerType,
                       @RequestParam(value = "basePrice", defaultValue = "1500000") Double basePrice,
                       Model model) {

        List<Airport> airports = airportService.getAllAirports();
        List<Airline> airlines = airlineService.getAllAirlines();
        List<TaxFeeConfig> configs = taxFeeService.getAllTaxFeeConfigs();

        Airport depAirport = (depAirportId != null)
                ? airportService.getAirportById(depAirportId)
                : (!airports.isEmpty() ? airports.get(0) : null);

        Airport arrAirport = (arrAirportId != null)
                ? airportService.getAirportById(arrAirportId)
                : (airports.size() > 1 ? airports.get(1) : depAirport);

        Airline selectedAirline = (airlineId != null)
                ? airlineService.getAirlineById(airlineId)
                : (!airlines.isEmpty() ? airlines.get(0) : null);

        FareBreakdownDTO simulation = taxFeeService.calculateFareBreakdown(
                basePrice, depAirport, arrAirport, selectedAirline, seatClass, passengerType
        );

        double avgDepartureFee = airports.stream()
                .mapToDouble(Airport::getTotalDepartureFee)
                .average()
                .orElse(0.0);

        long activeConfigCount = configs.stream()
                .filter(c -> "ACTIVE".equalsIgnoreCase(c.getStatus()))
                .count();

        model.addAttribute("airports", airports);
        model.addAttribute("airlines", airlines);
        model.addAttribute("taxFeeConfigs", configs);
        model.addAttribute("simulation", simulation);
        model.addAttribute("selectedDepAirportId", depAirport != null ? depAirport.getId() : null);
        model.addAttribute("selectedArrAirportId", arrAirport != null ? arrAirport.getId() : null);
        model.addAttribute("selectedAirlineId", selectedAirline != null ? selectedAirline.getId() : null);
        model.addAttribute("selectedSeatClass", seatClass);
        model.addAttribute("selectedPassengerType", passengerType);
        model.addAttribute("selectedBasePrice", basePrice);
        model.addAttribute("avgDepartureFee", avgDepartureFee);
        model.addAttribute("activeConfigCount", activeConfigCount);
        model.addAttribute("activeMenu", "tax-fees");
        model.addAttribute("pageTitle", "Cấu Hình Giá Thuế & Chi Phí Từng Sân Bay");

        return "admin/tax-fees/list";
    }

    @GetMapping("/create")
    public String createForm(Model model) {
        model.addAttribute("taxFeeConfig", new TaxFeeConfig());
        model.addAttribute("airports", airportService.getAllAirports());
        model.addAttribute("airlines", airlineService.getAllAirlines());
        model.addAttribute("activeMenu", "tax-fees");
        model.addAttribute("pageTitle", "Thêm Cấu Hình Thuế & Phí Hàng Không");
        return "admin/tax-fees/form";
    }

    @GetMapping("/edit/{id}")
    public String editForm(@PathVariable("id") Long id, Model model, RedirectAttributes ra) {
        TaxFeeConfig config = taxFeeService.getTaxFeeConfigById(id);
        if (config == null) {
            ra.addFlashAttribute("errorMessage", "Không tìm thấy cấu hình thuế/phí!");
            return "redirect:/admin/tax-fees";
        }
        model.addAttribute("taxFeeConfig", config);
        model.addAttribute("airports", airportService.getAllAirports());
        model.addAttribute("airlines", airlineService.getAllAirlines());
        model.addAttribute("activeMenu", "tax-fees");
        model.addAttribute("pageTitle", "Chỉnh Sửa Cấu Hình Thuế & Phí");
        return "admin/tax-fees/form";
    }

    @PostMapping("/save")
    public String save(@ModelAttribute("taxFeeConfig") TaxFeeConfig config,
                       @RequestParam(value = "airportId", required = false) Long airportId,
                       @RequestParam(value = "airlineId", required = false) Long airlineId,
                       RedirectAttributes ra) {
        if (airportId != null && airportId > 0) {
            config.setAirport(airportService.getAirportById(airportId));
        } else {
            config.setAirport(null);
        }

        if (airlineId != null && airlineId > 0) {
            config.setAirline(airlineService.getAirlineById(airlineId));
        } else {
            config.setAirline(null);
        }

        if (config.getMandatory() == null) {
            config.setMandatory(false);
        }

        taxFeeService.saveTaxFeeConfig(config);
        ra.addFlashAttribute("successMessage", "Đã lưu cấu hình thuế/phí và đồng bộ lại giá toàn bộ chuyến bay!");
        return "redirect:/admin/tax-fees";
    }

    @PostMapping("/airport-fee/update")
    public String updateAirportFee(@RequestParam("airportId") Long airportId,
                                   @RequestParam("airportGroup") String airportGroup,
                                   @RequestParam("passengerServiceFee") Double passengerServiceFee,
                                   @RequestParam("securityScreeningFee") Double securityScreeningFee,
                                   @RequestParam("infrastructureFee") Double infrastructureFee,
                                   @RequestParam("groundServiceFee") Double groundServiceFee,
                                   RedirectAttributes ra) {
        Airport airport = airportService.getAirportById(airportId);
        if (airport != null) {
            airport.setAirportGroup(airportGroup);
            airport.setPassengerServiceFee(passengerServiceFee);
            airport.setSecurityScreeningFee(securityScreeningFee);
            airport.setInfrastructureFee(infrastructureFee);
            airport.setGroundServiceFee(groundServiceFee);
            airportService.saveAirport(airport);
            ra.addFlashAttribute("successMessage",
                    "Đã cập nhật biểu phí sân bay " + airport.getCode() + " (" + airport.getName() + ") và tính lại giá các chuyến bay liên quan!");
        } else {
            ra.addFlashAttribute("errorMessage", "Không tìm thấy sân bay để cập nhật chi phí!");
        }
        return "redirect:/admin/tax-fees";
    }

    @GetMapping("/toggle/{id}")
    public String toggleStatus(@PathVariable("id") Long id, RedirectAttributes ra) {
        TaxFeeConfig updated = taxFeeService.toggleStatus(id);
        if (updated != null) {
            ra.addFlashAttribute("successMessage",
                    "Đã chuyển trạng thái khoản thu [" + updated.getName() + "] sang " + updated.getStatus() + "!");
        }
        return "redirect:/admin/tax-fees";
    }

    @GetMapping("/delete/{id}")
    public String delete(@PathVariable("id") Long id, RedirectAttributes ra) {
        taxFeeService.deleteTaxFeeConfig(id);
        ra.addFlashAttribute("successMessage", "Đã xóa khoản cấu hình thuế/phí và cập nhật lại giá chuyến bay!");
        return "redirect:/admin/tax-fees";
    }
}
