package com.example.userservice.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.rabbit.config.RetryInterceptorBuilder;
import org.springframework.amqp.rabbit.config.SimpleRabbitListenerContainerFactory;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.boot.autoconfigure.amqp.SimpleRabbitListenerContainerFactoryConfigurer;
import org.springframework.amqp.rabbit.retry.RepublishMessageRecoverer;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

// Khai báo giống booking-service để dù bên nào chạy trước thì queue vẫn tồn tại
@Configuration
public class RabbitConfig {
    public static final String EXCHANGE = "booking.exchange";
    public static final String QUEUE = "notification.queue";
    public static final String ROUTING_KEY = "booking.event";
    public static final String EMAIL_QUEUE = "email.queue";
    public static final String DLX = "user.dlx";
    public static final String DLQ = "user.events.dlq";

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

    // Hàng đợi riêng cho email (cùng routing key): Gmail chậm hay lỗi không ảnh hưởng thông báo trên web
    @Bean
    public Queue emailQueue() {
        return new Queue(EMAIL_QUEUE, true);
    }

    @Bean
    public Binding emailBinding(Queue emailQueue, DirectExchange bookingExchange) {
        return BindingBuilder.bind(emailQueue).to(bookingExchange).with(ROUTING_KEY);
    }

    @Bean
    public DirectExchange userDlx() {
        return new DirectExchange(DLX);
    }

    @Bean
    public Queue userEventsDlq() {
        return new Queue(DLQ, true);
    }

    @Bean
    public Binding userEventsDlqBinding(Queue userEventsDlq, DirectExchange userDlx) {
        return BindingBuilder.bind(userEventsDlq).to(userDlx).with(DLQ);
    }

    // Chỉ email mới thử lại 4 lần (2s, 4s, 8s) rồi vào hàng đợi lỗi; thông báo trên web vẫn gửi lại đến khi được
    @Bean
    public SimpleRabbitListenerContainerFactory emailListenerFactory(SimpleRabbitListenerContainerFactoryConfigurer configurer,
                                                                    ConnectionFactory connectionFactory,
                                                                    RabbitTemplate rabbitTemplate) {
        SimpleRabbitListenerContainerFactory factory = new SimpleRabbitListenerContainerFactory();
        configurer.configure(factory, connectionFactory);
        factory.setAdviceChain(RetryInterceptorBuilder.stateless()
                .maxAttempts(4)
                .backOffOptions(2000, 2.0, 10000)
                .recoverer(new RepublishMessageRecoverer(rabbitTemplate, DLX, DLQ))
                .build());
        return factory;
    }

    @Bean
    public MessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
