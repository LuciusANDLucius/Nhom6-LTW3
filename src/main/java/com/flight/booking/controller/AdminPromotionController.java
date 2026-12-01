package com.flight.booking.controller;

import com.flight.booking.entity.Promotion;
import com.flight.booking.service.PromotionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin/promotions")
@RequiredArgsConstructor
public class AdminPromotionController {

    private final PromotionService promotionService;

    @GetMapping
    public String list(Model model) {
        model.addAttribute("promotions", promotionService.getAllPromotions());
        model.addAttribute("activeMenu", "promotions");
        return "admin/promotions/list";
    }

    @GetMapping("/create")
    public String createForm(Model model) {
        model.addAttribute("promotion", new Promotion());
        model.addAttribute("activeMenu", "promotions");
        return "admin/promotions/form";
    }

    @PostMapping("/save")
    public String save(@ModelAttribute("promotion") Promotion promotion, RedirectAttributes ra) {
        promotionService.savePromotion(promotion);
        ra.addFlashAttribute("successMessage", "Lưu chương trình khuyến mãi thành công!");
        return "redirect:/admin/promotions";
    }

    @GetMapping("/edit/{id}")
    public String editForm(@PathVariable("id") Long id, Model model, RedirectAttributes ra) {
        Promotion promo = promotionService.getPromotionById(id);
        if (promo == null) {
            ra.addFlashAttribute("errorMessage", "Không tìm thấy khuyến mãi!");
            return "redirect:/admin/promotions";
        }
        model.addAttribute("promotion", promo);
        model.addAttribute("activeMenu", "promotions");
        return "admin/promotions/form";
    }

    @GetMapping("/delete/{id}")
    public String delete(@PathVariable("id") Long id, RedirectAttributes ra) {
        try {
            promotionService.deletePromotion(id);
            ra.addFlashAttribute("successMessage", "Xóa khuyến mãi thành công!");
        } catch (Exception e) {
            ra.addFlashAttribute("errorMessage", "Có lỗi xảy ra khi xóa khuyến mãi!");
        }
        return "redirect:/admin/promotions";
    }
}

