package com.example.flightservice.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * - Nhận sự kiện đổi trạng thái chuyến từ airline-api (airline.exchange -> flight.status.queue).
 * - Phát sự kiện nội bộ sang flight.exchange (flight.cancelled / flight.delayed) để booking-service xử lý.
 */
@Configuration
public class RabbitConfig {
    public static final String AIRLINE_EXCHANGE = "airline.exchange";
    public static final String FLIGHT_STATUS_QUEUE = "flight.status.queue";
    public static final String AIRLINE_STATUS_KEY = "flight.status.changed";

    // Hãng tạo chuyến mới hoặc đổi giá/giờ: airline.exchange -> flight.upsert.queue
    public static final String FLIGHT_UPSERT_QUEUE = "flight.upsert.queue";
    public static final String AIRLINE_UPSERT_KEY = "flight.upserted";

    // Hãng thay đổi trạng thái ghế: airline.exchange -> flight.seat.queue
    public static final String FLIGHT_SEAT_QUEUE = "flight.seat.queue";
    public static final String AIRLINE_SEAT_KEY = "flight.seat.updated";

    public static final String FLIGHT_EXCHANGE = "flight.exchange";
    public static final String FLIGHT_CANCELLED_KEY = "flight.cancelled";
    public static final String FLIGHT_DELAYED_KEY = "flight.delayed";
    public static final String FLIGHT_RESCHEDULED_KEY = "flight.rescheduled";

    @Bean
    public TopicExchange airlineExchange() {
        return new TopicExchange(AIRLINE_EXCHANGE, true, false);
    }

    @Bean
    public Queue flightStatusQueue() {
        return new Queue(FLIGHT_STATUS_QUEUE, true);
    }

    @Bean
    public Binding flightStatusBinding(Queue flightStatusQueue, TopicExchange airlineExchange) {
        return BindingBuilder.bind(flightStatusQueue).to(airlineExchange).with(AIRLINE_STATUS_KEY);
    }

    @Bean
    public Queue flightUpsertQueue() {
        return new Queue(FLIGHT_UPSERT_QUEUE, true);
    }

    @Bean
    public Binding flightUpsertBinding(Queue flightUpsertQueue, TopicExchange airlineExchange) {
        return BindingBuilder.bind(flightUpsertQueue).to(airlineExchange).with(AIRLINE_UPSERT_KEY);
    }

    @Bean
    public Queue flightSeatQueue() {
        return new Queue(FLIGHT_SEAT_QUEUE, true);
    }

    @Bean
    public Binding flightSeatBinding(Queue flightSeatQueue, TopicExchange airlineExchange) {
        return BindingBuilder.bind(flightSeatQueue).to(airlineExchange).with(AIRLINE_SEAT_KEY);
    }

    @Bean
    public TopicExchange flightExchange() {
        return new TopicExchange(FLIGHT_EXCHANGE, true, false);
    }

    @Bean
    public MessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
