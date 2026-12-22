package com.example.airlineapi.messaging;

import com.example.airlineapi.config.RabbitConfig;
import com.example.airlineapi.service.CheckInService;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Nhận sự kiện đồng bộ vé đã thanh toán / đổi chuyến / hủy từ booking-service (qua RabbitMQ)
 * để cập nhật bảng airline_checkins của hãng bay (ghế được chốt/nhả qua API đối tác /v1/partner).
 */
@Component
public class BookingTicketSyncListener {

    private final CheckInService checkInService;

    public BookingTicketSyncListener(CheckInService checkInService) {
        this.checkInService = checkInService;
    }

    @RabbitListener(queues = RabbitConfig.CHECKIN_SYNC_QUEUE)
    public void onBookingTicketSync(Map<String, Object> event) {
        // Ghế đã được chốt / nhả đồng bộ qua API đối tác (/v1/partner); sự kiện chỉ còn tạo hồ sơ check-in.
        // Không bắt lỗi ở đây: lỗi thì Spring thử lại, hết lượt thì chuyển tin sang hàng đợi lỗi (RabbitConfig).
        checkInService.syncFromBookingEvent(event);
    }
}
