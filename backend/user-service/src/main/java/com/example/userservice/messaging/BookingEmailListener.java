package com.example.userservice.messaging;

import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.Map;

// Gửi email về địa chỉ của tài khoản đặt vé. Gửi lỗi thì ném ra để Spring thử lại, hết lượt vào hàng đợi lỗi.
@Component
public class BookingEmailListener {
    private static final Logger log = LoggerFactory.getLogger(BookingEmailListener.class);

    // Không gửi mail khi giữ chỗ hoặc hết hạn giữ chỗ để đỡ rác hộp thư
    private static final Map<String, String> SUBJECTS = Map.of(
            "BOOKING_SUCCESS", "Đặt vé thành công",
            "BOOKING_EXCHANGED", "Đổi vé thành công",
            "BOOKING_CANCELLED", "Đơn đặt vé đã được hủy",
            "BOOKING_REFUNDED", "Đã hoàn tiền cho đơn đặt vé",
            "FLIGHT_CANCELLED", "Chuyến bay của bạn bị hủy",
            "FLIGHT_DELAYED", "Chuyến bay của bạn bị hoãn",
            "FLIGHT_RESCHEDULED", "Chuyến bay của bạn đổi giờ",
            "FLIGHT_REMINDER", "Nhắc lịch bay");

    private final UserRepository userRepository;
    private final EmailService emailService;

    public BookingEmailListener(UserRepository userRepository, EmailService emailService) {
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    // Thông báo hủy có chứa lý do do khách tự gõ. Không đưa vào email: ai cũng đăng ký được bằng email người khác,
    // rồi mượn hộp thư của sàn để gửi nội dung tùy ý (kể cả đường link lừa đảo) tới người đó.
    private static String emailBody(Map<String, Object> event) {
        if (!"BOOKING_CANCELLED".equals(String.valueOf(event.get("type")))) {
            return String.valueOf(event.get("message"));
        }
        return "Đơn đặt vé của quý khách đã được hủy. Vui lòng đăng nhập và xem mục \"Chuyến bay của tôi\" "
                + "để biết chi tiết và số tiền được hoàn (nếu có).";
    }

    @RabbitListener(queues = RabbitConfig.EMAIL_QUEUE, containerFactory = "emailListenerFactory")
    public void onBookingEvent(Map<String, Object> event) {
        String subject = SUBJECTS.get(String.valueOf(event.get("type")));
        if (subject == null || !emailService.isEnabled()) return;

        String bookingCode = String.valueOf(event.get("bookingCode"));
        Long userId = ((Number) event.get("userId")).longValue();
        userRepository.findById(userId).ifPresentOrElse(user -> {
            // Chưa xác minh thì có thể là email của người khác
            if (!user.isEmailVerified() && !emailService.isOverridden()) {
                log.info("Bỏ qua email đơn {}: user {} chưa xác minh email", bookingCode, userId);
                return;
            }
            emailService.send(user.getEmail(), subject + " - " + bookingCode, "Mã đặt chỗ", bookingCode, emailBody(event));
            log.info("Đã gửi email {} của đơn {} cho user {}", event.get("type"), bookingCode, userId);
        }, () -> log.warn("Không tìm thấy user {} để gửi email đơn {}", userId, bookingCode));
    }
}
