package com.example.userservice.messaging;

import com.example.userservice.model.Notification;
import com.example.userservice.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Map;

// Nhận sự kiện đặt vé / hủy vé từ booking-service và lưu thành thông báo cho người dùng
@Component
public class BookingEventListener {
    private static final Logger log = LoggerFactory.getLogger(BookingEventListener.class);

    private final NotificationService notificationService;

    public BookingEventListener(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @RabbitListener(queues = RabbitConfig.QUEUE)
    public void onBookingEvent(Map<String, Object> event) {
        Notification notification = new Notification();
        notification.setUserId(((Number) event.get("userId")).longValue());
        notification.setType(String.valueOf(event.get("type")));
        notification.setMessage(String.valueOf(event.get("message")));
        notificationService.create(notification);
        log.info("Đã tạo thông báo {} cho user {}", notification.getType(), notification.getUserId());
    }
}
