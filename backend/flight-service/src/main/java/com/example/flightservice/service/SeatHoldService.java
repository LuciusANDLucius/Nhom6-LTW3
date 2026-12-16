package com.example.flightservice.service;

import com.example.flightservice.dto.SeatHoldResponse;
import com.example.flightservice.exception.BadRequestException;
import com.example.flightservice.exception.ConflictException;
import com.example.flightservice.exception.SeatNotFoundException;
import com.example.flightservice.model.Seat;
import com.example.flightservice.repository.SeatRepository;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Giữ ghế tạm thời 10 phút bằng Redis: khóa seat-hold:{seatId} có giá trị là id người giữ và tự hết hạn sau 10 phút.
 * Trong 10 phút chờ thanh toán, ghế ở trạng thái HELD và chỉ được chốt BOOKED khi người giữ hoàn tất thanh toán.
 */
@Service
public class SeatHoldService {
    public static final Duration HOLD_TIME = Duration.ofMinutes(10);

    private final StringRedisTemplate redis;
    private final SeatRepository seatRepository;

    public SeatHoldService(StringRedisTemplate redis, SeatRepository seatRepository) {
        this.redis = redis;
        this.seatRepository = seatRepository;
    }

    private String key(Long seatId) {
        return "seat-hold:" + seatId;
    }

    // Giữ ghế 10 phút cho user. Nếu chính user đó đang giữ thì giữ nguyên quyền (không ghi đè người khác).
    public SeatHoldResponse hold(Long seatId, Long userId) {
        Seat seat = seatRepository.findById(seatId)
                .orElseThrow(() -> new SeatNotFoundException("Không tìm thấy Seat có id = " + seatId));
        if (!"AVAILABLE".equals(seat.getStatus())) {
            throw new BadRequestException("Ghế " + seat.getSeatNumber() + " đã có người đặt!");
        }
        String me = String.valueOf(userId);
        String redisKey = key(seatId);
        Boolean acquired = redis.opsForValue().setIfAbsent(redisKey, me, HOLD_TIME);
        if (!Boolean.TRUE.equals(acquired)) {
            String currentHolder = redis.opsForValue().get(redisKey);
            if (!me.equals(currentHolder)) {
                throw new ConflictException("Ghế " + seat.getSeatNumber() + " đang được người khác giữ, vui lòng chọn ghế khác!");
            }
            Long ttl = redis.getExpire(redisKey, TimeUnit.SECONDS);
            if (ttl == null || ttl <= 0) {
                redis.expire(redisKey, HOLD_TIME);
                ttl = HOLD_TIME.getSeconds();
            }
            return SeatHoldResponse.of(seat, userId, userId, ttl);
        }
        return SeatHoldResponse.of(seat, userId, userId, HOLD_TIME.getSeconds());
    }

    // Kiểm tra trạng thái giữ ghế hiện tại trong Redis (ai giữ, còn bao nhiêu giây của mốc 10 phút)
    public SeatHoldResponse getHoldStatus(Long seatId, Long requesterId) {
        Seat seat = seatRepository.findById(seatId)
                .orElseThrow(() -> new SeatNotFoundException("Không tìm thấy Seat có id = " + seatId));
        try {
            String redisKey = key(seatId);
            String holder = redis.opsForValue().get(redisKey);
            Long ttl = holder != null ? redis.getExpire(redisKey, TimeUnit.SECONDS) : 0L;
            Long holderId = holder != null ? Long.parseLong(holder) : null;
            long remaining = (ttl != null && ttl > 0) ? ttl : 0L;
            return SeatHoldResponse.of(seat, holderId, requesterId, remaining);
        } catch (RuntimeException e) {
            return SeatHoldResponse.of(seat, null, requesterId, 0L);
        }
    }

    // Nhả ghế nếu đúng là mình đang giữ
    public void release(Long seatId, Long userId) {
        try {
            if (String.valueOf(userId).equals(redis.opsForValue().get(key(seatId)))) {
                redis.delete(key(seatId));
            }
        } catch (RuntimeException ignored) {
            // Redis lỗi: khóa không còn hiệu lực
        }
    }

    // Xóa khóa giữ ghế (khi ghế đã chốt BOOKED hoặc hủy đơn)
    public void clear(Long seatId) {
        try {
            redis.delete(key(seatId));
        } catch (RuntimeException ignored) {
        }
    }

    // Đánh dấu HELD (chỉ trong dữ liệu trả về, không lưu DB) cho các ghế đang bị giữ
    public void markHeldSeats(List<Seat> seats) {
        try {
            List<String> keys = seats.stream().map(s -> key(s.getId())).toList();
            List<String> holders = redis.opsForValue().multiGet(keys);
            for (int i = 0; i < seats.size(); i++) {
                if (holders != null && holders.get(i) != null && "AVAILABLE".equals(seats.get(i).getStatus())) {
                    seats.get(i).setStatus("HELD");
                }
            }
        } catch (RuntimeException e) {
            // Redis lỗi thì coi như không ghế nào bị giữ
        }
    }
}
