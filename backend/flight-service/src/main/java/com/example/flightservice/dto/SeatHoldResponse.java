package com.example.flightservice.dto;

import com.example.flightservice.model.Seat;

import java.time.LocalDateTime;

/**
 * Thông tin ghế kèm trạng thái giữ chỗ 10 phút trong Redis.
 * Giữ đầy đủ các trường id, flightId, seatNumber, seatClass, status ở mức top-level để tương thích ngược với SeatInfo.
 */
public record SeatHoldResponse(
        Long id,
        Long flightId,
        String seatNumber,
        String seatClass,
        String status,
        boolean held,
        Long heldByUserId,
        boolean heldByCurrentUser,
        long holdRemainingSeconds,
        LocalDateTime holdExpiresAt) {

    public static SeatHoldResponse of(Seat seat, Long holderId, Long requesterId, long remainingSeconds) {
        boolean isHeld = holderId != null && remainingSeconds > 0 && "AVAILABLE".equals(seat.getStatus());
        String effectiveStatus = isHeld ? "HELD" : seat.getStatus();
        boolean mine = isHeld && requesterId != null && requesterId.equals(holderId);
        LocalDateTime expiresAt = isHeld ? LocalDateTime.now().plusSeconds(remainingSeconds) : null;
        return new SeatHoldResponse(
                seat.getId(),
                seat.getFlightId(),
                seat.getSeatNumber(),
                seat.getSeatClass(),
                effectiveStatus,
                isHeld,
                isHeld ? holderId : null,
                mine,
                isHeld ? remainingSeconds : 0L,
                expiresAt);
    }
}
