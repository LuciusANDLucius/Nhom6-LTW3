package com.flight.booking.interceptor;

import com.flight.booking.entity.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class AdminAuthInterceptor implements HandlerInterceptor {

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        String uri = request.getRequestURI();

        // Cho phép truy cập trang login và xử lý login
        if (uri.startsWith("/admin/login") || uri.startsWith("/css/") || uri.startsWith("/js/")
                || uri.startsWith("/images/") || uri.startsWith("/h2-console")) {
            return true;
        }

        // Kiểm tra session người dùng
        HttpSession session = request.getSession(false);
        if (session != null) {
            User adminUser = (User) session.getAttribute("adminUser");
            if (adminUser != null) {
                // Kiểm tra vai trò được phép vào Admin CMS: ADMIN hoặc STAFF
                if ("ADMIN".equalsIgnoreCase(adminUser.getRole()) || "STAFF".equalsIgnoreCase(adminUser.getRole())) {
                    return true;
                }
            }
        }

        // Chưa đăng nhập hoặc không đủ quyền, điều hướng về login
        response.sendRedirect("/admin/login?error=unauthorized");
        return false;
    }
}

