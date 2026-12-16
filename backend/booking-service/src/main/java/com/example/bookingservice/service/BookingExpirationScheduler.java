package com.example.bookingservice.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Quét định kỳ mỗi 30 giây các đơn đang giữ chỗ 10 phút (PENDING_PAYMENT) đã quá hạn
 * để tự động chuyển sang EXPIRED và nhả ghế.
 */
@Component
public class BookingExpirationScheduler {
    private static final Logger log = LoggerFactory.getLogger(BookingExpirationScheduler.class);

    private final BookingService bookingService;

    public BookingExpirationScheduler(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @Scheduled(fixedDelayString = "${booking.hold.sweep-interval-ms:30000}", initialDelay = 15000)
    public void sweepExpiredHolds() {
        try {
            int count = bookingService.expirePendingBookings();
            if (count > 0) {
                log.info("Đã hết hạn và nhả ghế cho {} đơn giữ chỗ quá 10 phút", count);
            }
        } catch (RuntimeException e) {
            log.warn("Lỗi khi quét đơn giữ chỗ hết hạn: {}", e.getMessage());
        }
    }
}
