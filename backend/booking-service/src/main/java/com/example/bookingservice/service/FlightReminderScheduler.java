package com.example.bookingservice.service;

import com.example.bookingservice.messaging.BookingEventPublisher;
import com.example.bookingservice.model.Booking;
import com.example.bookingservice.repository.BookingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

// Nhắc khách trước giờ bay 24 giờ (lúc mở làm thủ tục trực tuyến): thông báo trên web và email
@Component
public class FlightReminderScheduler {
    private static final Logger log = LoggerFactory.getLogger(FlightReminderScheduler.class);
    private static final List<String> FLYING_STATUSES = List.of("CONFIRMED", "EXCHANGED");
    private static final int REMIND_BEFORE_HOURS = 24;
    private static final int TOO_LATE_HOURS = 1;
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy");

    private final BookingRepository repository;
    private final BookingLocks locks;
    private final BookingEventPublisher eventPublisher;

    public FlightReminderScheduler(BookingRepository repository, BookingLocks locks,
                                   BookingEventPublisher eventPublisher) {
        this.repository = repository;
        this.locks = locks;
        this.eventPublisher = eventPublisher;
    }

    @Scheduled(fixedDelayString = "${booking.reminder.interval-ms:300000}", initialDelay = 20000)
    public void remind() {
        LocalDateTime now = LocalDateTime.now();
        List<Booking> upcoming = repository.findByStatusInAndDepartureTimeBetween(FLYING_STATUSES,
                now.plusHours(TOO_LATE_HOURS), now.plusHours(REMIND_BEFORE_HOURS));
        for (Booking candidate : upcoming) {
            if (!isDue(candidate, now)) continue;
            try {
                locks.lockedTransaction(candidate.getId(), () -> {
                    // Đọc lại trong khóa: đơn có thể vừa bị hủy hoặc đổi chuyến
                    repository.findById(candidate.getId()).filter(b -> isDue(b, now)).ifPresent(this::send);
                    return null;
                });
            } catch (RuntimeException e) {
                log.warn("Chưa nhắc được lịch bay của đơn {}, sẽ thử lại: {}", candidate.getBookingCode(), e.getMessage());
            }
        }
    }

    private boolean isDue(Booking b, LocalDateTime now) {
        LocalDateTime departure = b.getDepartureTime();
        if (!FLYING_STATUSES.contains(b.getStatus()) || departure == null
                || departure.isBefore(now.plusHours(TOO_LATE_HOURS))
                || departure.isAfter(now.plusHours(REMIND_BEFORE_HOURS))) {
            return false;
        }
        LocalDateTime reminded = b.getRemindedDeparture();
        if (reminded != null && departure.isBefore(reminded.plusHours(REMIND_BEFORE_HOURS))) {
            return false;
        }
        // Vừa mua hoặc đổi vé trong vòng 24 giờ trước giờ bay: đã có email đặt vé, không nhắc thêm
        LocalDateTime window = departure.minusHours(REMIND_BEFORE_HOURS);
        return !isAfter(b.getPaidAt(), window) && !isAfter(b.getExchangedAt(), window);
    }

    private static boolean isAfter(LocalDateTime time, LocalDateTime other) {
        return time != null && time.isAfter(other);
    }

    private void send(Booking b) {
        b.setRemindedDeparture(b.getDepartureTime());
        repository.save(b);
        eventPublisher.publishReliably("FLIGHT_REMINDER", b.getUserId(), b.getBookingCode(),
                "Chuyến " + b.getFlightNumber() + " " + b.getDepartureCode() + " → " + b.getArrivalCode()
                        + " khởi hành lúc " + b.getDepartureTime().format(TIME)
                        + ". Quý khách có thể làm thủ tục trực tuyến ngay bây giờ trên trang của hãng bay.");
    }
}
