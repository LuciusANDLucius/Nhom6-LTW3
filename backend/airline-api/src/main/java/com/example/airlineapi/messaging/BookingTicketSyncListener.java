package com.example.airlineapi.messaging;

import com.example.airlineapi.config.RabbitConfig;
import com.example.airlineapi.service.AirlineSeatService;
import com.example.airlineapi.service.CheckInService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Nhận sự kiện đồng bộ vé đã thanh toán / đổi chuyến / hủy từ booking-service (qua RabbitMQ)
 * để cập nhật bảng airline_checkins và trạng thái ghế airline_seats của hãng bay.
 */
@Component
public class BookingTicketSyncListener {
    private static final Logger log = LoggerFactory.getLogger(BookingTicketSyncListener.class);

    private final CheckInService checkInService;
    private final AirlineSeatService seatService;

    public BookingTicketSyncListener(CheckInService checkInService, AirlineSeatService seatService) {
        this.checkInService = checkInService;
        this.seatService = seatService;
    }

    @RabbitListener(queues = RabbitConfig.CHECKIN_SYNC_QUEUE)
    public void onBookingTicketSync(Map<String, Object> event) {
        try {
            checkInService.syncFromBookingEvent(event);
            seatService.syncFromBookingEvent(event);
        } catch (RuntimeException e) {
            log.error("Lỗi đồng bộ vé sang hệ thống check-in/ghế hãng: {}", e.getMessage(), e);
        }
    }
}
