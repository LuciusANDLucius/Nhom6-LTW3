package com.example.airlineapi.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.rabbit.retry.MessageRecoverer;
import org.springframework.amqp.rabbit.retry.RepublishMessageRecoverer;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * - airline.exchange (topic): phát sự kiện flight.upserted & flight.status.changed sang flight-service.
 * - booking.exchange (direct, khớp với booking-service & user-service) -> airline.checkin.sync.queue:
 *   nhận dữ liệu vé đã thanh toán / đổi chuyến / hủy từ sàn để phục vụ hệ thống check-in của hãng bay.
 */
@Configuration
public class RabbitConfig {
    public static final String AIRLINE_EXCHANGE = "airline.exchange";
    public static final String STATUS_CHANGED_KEY = "flight.status.changed";
    public static final String UPSERTED_KEY = "flight.upserted";
    public static final String SEAT_UPDATED_KEY = "flight.seat.updated";

    public static final String BOOKING_EXCHANGE = "booking.exchange";
    public static final String CHECKIN_SYNC_QUEUE = "airline.checkin.sync.queue";
    public static final String TICKET_SYNC_KEY = "booking.ticket.sync";
    public static final String CHECKIN_DLX = "airline.checkin.dlx";
    public static final String CHECKIN_SYNC_DLQ = "airline.checkin.sync.dlq";

    @Bean
    public TopicExchange airlineExchange() {
        return new TopicExchange(AIRLINE_EXCHANGE, true, false);
    }

    @Bean
    public DirectExchange bookingExchange() {
        return new DirectExchange(BOOKING_EXCHANGE);
    }

    @Bean
    public Queue airlineCheckinSyncQueue() {
        return new Queue(CHECKIN_SYNC_QUEUE, true);
    }

    @Bean
    public Binding airlineCheckinSyncBinding(Queue airlineCheckinSyncQueue, DirectExchange bookingExchange) {
        return BindingBuilder.bind(airlineCheckinSyncQueue).to(bookingExchange).with(TICKET_SYNC_KEY);
    }

    // Tin đồng bộ vé xử lý lỗi sau các lần thử lại được giữ ở hàng đợi này để xem và gửi lại
    @Bean
    public DirectExchange checkinDlx() {
        return new DirectExchange(CHECKIN_DLX);
    }

    @Bean
    public Queue checkinSyncDlq() {
        return new Queue(CHECKIN_SYNC_DLQ, true);
    }

    @Bean
    public Binding checkinSyncDlqBinding(Queue checkinSyncDlq, DirectExchange checkinDlx) {
        return BindingBuilder.bind(checkinSyncDlq).to(checkinDlx).with(CHECKIN_SYNC_DLQ);
    }

    @Bean
    public MessageRecoverer messageRecoverer(RabbitTemplate rabbitTemplate) {
        return new RepublishMessageRecoverer(rabbitTemplate, CHECKIN_DLX, CHECKIN_SYNC_DLQ);
    }

    @Bean
    public MessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
