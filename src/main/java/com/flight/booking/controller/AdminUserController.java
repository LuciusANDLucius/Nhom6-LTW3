package com.flight.booking.controller;

import com.flight.booking.entity.User;
import com.flight.booking.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;

    @GetMapping
    public String list(Model model) {
        model.addAttribute("users", userService.getAllUsers());
        model.addAttribute("activeMenu", "users");
        return "admin/users/list";
    }

    @GetMapping("/create")
    public String createForm(Model model) {
        model.addAttribute("user", new User());
        model.addAttribute("activeMenu", "users");
        return "admin/users/form";
    }

    @PostMapping("/save")
    public String save(@ModelAttribute("user") User user, RedirectAttributes ra) {
        userService.saveUser(user);
        ra.addFlashAttribute("successMessage", "Lưu thông tin người dùng thành công!");
        return "redirect:/admin/users";
    }

    @GetMapping("/edit/{id}")
    public String editForm(@PathVariable("id") Long id, Model model, RedirectAttributes ra) {
        User user = userService.getUserById(id);
        if (user == null) {
            ra.addFlashAttribute("errorMessage", "Không tìm thấy người dùng!");
            return "redirect:/admin/users";
        }
        model.addAttribute("user", user);
        model.addAttribute("activeMenu", "users");
        return "admin/users/form";
    }

    @GetMapping("/toggle-status/{id}")
    public String toggleStatus(@PathVariable("id") Long id, RedirectAttributes ra) {
        User user = userService.getUserById(id);
        if (user != null) {
            String newStatus = "ACTIVE".equalsIgnoreCase(user.getStatus()) ? "LOCKED" : "ACTIVE";
            userService.updateUserStatus(id, newStatus);
            ra.addFlashAttribute("successMessage", "Thay đổi trạng thái tài khoản thành công!");
        }
        return "redirect:/admin/users";
    }

    @GetMapping("/delete/{id}")
    public String delete(@PathVariable("id") Long id, RedirectAttributes ra) {
        try {
            userService.deleteUser(id);
            ra.addFlashAttribute("successMessage", "Xóa người dùng thành công!");
        } catch (Exception e) {
            ra.addFlashAttribute("errorMessage", "Không thể xóa người dùng do có đơn vé liên kết!");
        }
        return "redirect:/admin/users";
    }
}

