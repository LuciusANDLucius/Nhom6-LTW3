package com.example.userservice.controller;

import com.example.userservice.exception.ForbiddenException;
import com.example.userservice.exception.UnauthorizedException;
import com.example.userservice.model.Notification;
import com.example.userservice.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping("/{id}")
    public Notification getById(@PathVariable Long id,
                                @RequestHeader(value = "X-User-Id", required = false) Long requesterId,
                                @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAuth(requesterId);
        Notification n = service.getById(id);
        checkOwnerOrAdmin(n.getUserId(), requesterId, role);
        return n;
    }

    @GetMapping("/user/{userId}")
    public List<Notification> getByUserId(@PathVariable Long userId,
                                          @RequestHeader(value = "X-User-Id", required = false) Long requesterId,
                                          @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAuth(requesterId);
        checkOwnerOrAdmin(userId, requesterId, role);
        return service.getByUserId(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Notification create(@RequestBody Notification notification,
                               @RequestHeader(value = "X-User-Role", required = false) String role) {
        if (!"ADMIN".equals(role)) {
            throw new ForbiddenException("Chỉ quản trị viên mới được tạo thông báo thủ công!");
        }
        return service.create(notification);
    }

    @PutMapping("/{id}/read")
    public Notification markAsRead(@PathVariable Long id,
                                   @RequestHeader(value = "X-User-Id", required = false) Long requesterId,
                                   @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAuth(requesterId);
        Notification n = service.getById(id);
        checkOwnerOrAdmin(n.getUserId(), requesterId, role);
        return service.markAsRead(id);
    }

    private void requireAuth(Long requesterId) {
        if (requesterId == null) {
            throw new UnauthorizedException("Vui lòng đăng nhập để tiếp tục!");
        }
    }

    private void checkOwnerOrAdmin(Long targetUserId, Long requesterId, String role) {
        if (!"ADMIN".equals(role) && !targetUserId.equals(requesterId)) {
            throw new ForbiddenException("Bạn chỉ được thao tác trên thông báo của chính mình!");
        }
    }
}
