package com.example.bookingservice.messaging;

import com.example.bookingservice.config.RabbitConfig;
import com.example.bookingservice.model.OutboxEvent;
import com.example.bookingservice.repository.OutboxEventRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Gửi các sự kiện còn chờ theo đúng thứ tự tạo. Chỉ đánh dấu đã gửi khi RabbitMQ xác nhận đã nhận;
 * lỗi thì dừng lại và thử lại ở lượt sau (hãng có thể nhận trùng nên phía nhận phải chịu được).
 */
@Component
public class OutboxRelay {
    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);
    private static final long CONFIRM_TIMEOUT_MS = 5000;

    private final OutboxEventRepository repository;
    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;

    public OutboxRelay(OutboxEventRepository repository, RabbitTemplate rabbitTemplate, ObjectMapper objectMapper) {
        this.repository = repository;
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
    }

    @Scheduled(fixedDelayString = "${booking.outbox.interval-ms:2000}", initialDelay = 5000)
    public void relay() {
        for (OutboxEvent event : repository.findTop50BySentAtIsNullOrderByIdAsc()) {
            try {
                Map<String, Object> payload = objectMapper.readValue(event.getPayload(), new TypeReference<>() {});
                payload.put("sequence", event.getId()); // bên nhận bỏ qua tin cũ hơn tin đã xử lý của cùng đơn
                rabbitTemplate.invoke(operations -> {
                    operations.convertAndSend(RabbitConfig.EXCHANGE, event.getRoutingKey(), payload);
                    operations.waitForConfirmsOrDie(CONFIRM_TIMEOUT_MS);
                    return null;
                });
            } catch (JsonProcessingException | RuntimeException e) {
                log.warn("Chưa gửi được sự kiện outbox #{}, sẽ thử lại: {}", event.getId(), e.getMessage());
                return;
            }
            event.markSent();
            repository.save(event);
        }
    }
}
