package com.flight.booking.controller;

import com.flight.booking.entity.Booking;
import com.flight.booking.service.BookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin/bookings")
@RequiredArgsConstructor
public class AdminBookingController {

    private final BookingService bookingService;

    @GetMapping
    public String list(Model model) {
        model.addAttribute("bookings", bookingService.getAllBookings());
        model.addAttribute("activeMenu", "bookings");
        return "admin/bookings/list";
    }

    @GetMapping("/detail/{id}")
    public String detail(@PathVariable("id") Long id, Model model, RedirectAttributes ra) {
        Booking booking = bookingService.getBookingById(id);
        if (booking == null) {
            ra.addFlashAttribute("errorMessage", "Không tìm thấy đơn đặt vé!");
            return "redirect:/admin/bookings";
        }
        model.addAttribute("booking", booking);
        model.addAttribute("tickets", bookingService.getTicketsByBookingId(id));
        model.addAttribute("activeMenu", "bookings");
        return "admin/bookings/detail";
    }

    @PostMapping("/status/{id}")
    public String updateStatus(@PathVariable("id") Long id,
                               @RequestParam("paymentStatus") String paymentStatus,
                               RedirectAttributes ra) {
        bookingService.updateBookingStatus(id, paymentStatus);
        ra.addFlashAttribute("successMessage", "Cập nhật trạng thái thanh toán đơn vé thành công!");
        return "redirect:/admin/bookings/detail/" + id;
    }

    @GetMapping("/delete/{id}")
    public String delete(@PathVariable("id") Long id, RedirectAttributes ra) {
        try {
            bookingService.deleteBooking(id);
            ra.addFlashAttribute("successMessage", "Xóa đơn vé thành công!");
        } catch (Exception e) {
            ra.addFlashAttribute("errorMessage", "Có lỗi xảy ra khi xóa đơn vé!");
        }
        return "redirect:/admin/bookings";
    }
}

