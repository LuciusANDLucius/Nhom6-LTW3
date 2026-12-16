package com.example.userservice.service;

import com.example.userservice.exception.NotificationNotFoundException;
import com.example.userservice.model.Notification;
import com.example.userservice.repository.NotificationRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {
    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) {
        this.repository = repository;
    }

    public Notification getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotificationNotFoundException("Không tìm thấy Notification có id = " + id));
    }

    public List<Notification> getByUserId(Long userId) {
        return repository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public Notification create(Notification notification) {
        notification.setRead(false);
        return repository.save(notification);
    }

    public Notification markAsRead(Long id) {
        Notification notification = getById(id);
        notification.setRead(true);
        return repository.save(notification);
    }
}
