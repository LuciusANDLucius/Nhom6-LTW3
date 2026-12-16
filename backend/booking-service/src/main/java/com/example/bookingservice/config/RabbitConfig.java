package com.example.bookingservice.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * - booking.exchange -> notification.queue: gửi thông báo sang user-service (đã có).
 * - flight.exchange -> booking.flight.events.queue: nhận sự kiện flight.cancelled / flight.delayed từ flight-service.
 * - booking.dlx -> booking.flight.events.dlq: chứa bản ghi lỗi sau khi thử lại quá 3 lần.
 */
@Configuration
public class RabbitConfig {
    public static final String EXCHANGE = "booking.exchange";
    public static final String QUEUE = "notification.queue";
    public static final String ROUTING_KEY = "booking.event";
    public static final String TICKET_SYNC_QUEUE = "airline.checkin.sync.queue";
    public static final String TICKET_SYNC_KEY = "booking.ticket.sync";

    public static final String FLIGHT_EXCHANGE = "flight.exchange";
    public static final String FLIGHT_EVENTS_QUEUE = "booking.flight.events.queue";
    public static final String FLIGHT_CANCELLED_KEY = "flight.cancelled";
    public static final String FLIGHT_DELAYED_KEY = "flight.delayed";
    public static final String FLIGHT_RESCHEDULED_KEY = "flight.rescheduled";

    public static final String DLX_EXCHANGE = "booking.dlx";
    public static final String DLQ_QUEUE = "booking.flight.events.dlq";
    public static final String DLQ_ROUTING_KEY = "booking.flight.dlq";

    @Bean
    public DirectExchange bookingExchange() {
        return new DirectExchange(EXCHANGE);
    }

    @Bean
    public Queue notificationQueue() {
        return new Queue(QUEUE, true);
    }

    @Bean
    public Binding notificationBinding(Queue notificationQueue, DirectExchange bookingExchange) {
        return BindingBuilder.bind(notificationQueue).to(bookingExchange).with(ROUTING_KEY);
    }

    @Bean
    public Queue airlineCheckinSyncQueue() {
        return new Queue(TICKET_SYNC_QUEUE, true);
    }

    @Bean
    public Binding airlineCheckinSyncBinding(Queue airlineCheckinSyncQueue, DirectExchange bookingExchange) {
        return BindingBuilder.bind(airlineCheckinSyncQueue).to(bookingExchange).with(TICKET_SYNC_KEY);
    }

    @Bean
    public TopicExchange flightExchange() {
        return new TopicExchange(FLIGHT_EXCHANGE, true, false);
    }

    @Bean
    public DirectExchange bookingDlx() {
        return new DirectExchange(DLX_EXCHANGE);
    }

    @Bean
    public Queue flightEventsDlq() {
        return new Queue(DLQ_QUEUE, true);
    }

    @Bean
    public Binding flightEventsDlqBinding(Queue flightEventsDlq, DirectExchange bookingDlx) {
        return BindingBuilder.bind(flightEventsDlq).to(bookingDlx).with(DLQ_ROUTING_KEY);
    }

    @Bean
    public Queue flightEventsQueue() {
        return QueueBuilder.durable(FLIGHT_EVENTS_QUEUE)
                .withArgument("x-dead-letter-exchange", DLX_EXCHANGE)
                .withArgument("x-dead-letter-routing-key", DLQ_ROUTING_KEY)
                .build();
    }

    @Bean
    public Binding flightCancelledBinding(Queue flightEventsQueue, TopicExchange flightExchange) {
        return BindingBuilder.bind(flightEventsQueue).to(flightExchange).with(FLIGHT_CANCELLED_KEY);
    }

    @Bean
    public Binding flightDelayedBinding(Queue flightEventsQueue, TopicExchange flightExchange) {
        return BindingBuilder.bind(flightEventsQueue).to(flightExchange).with(FLIGHT_DELAYED_KEY);
    }

    @Bean
    public Binding flightRescheduledBinding(Queue flightEventsQueue, TopicExchange flightExchange) {
        return BindingBuilder.bind(flightEventsQueue).to(flightExchange).with(FLIGHT_RESCHEDULED_KEY);
    }

    // Gửi/nhận tin nhắn dạng JSON
    @Bean
    public MessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
