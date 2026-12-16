package com.example.bookingservice.dto;

import java.util.List;

// Body của POST /api/bookings/{id}/exchange (đổi vé chuyến bị hãng hủy sang chuyến ngày khác cùng tuyến)
public class ExchangeRequest {
    private Long targetFlightId;
    private List<Long> seatIds;   // tùy chọn: nếu để trống hệ thống tự chọn ghế trống đúng hạng trên chuyến mới

    public Long getTargetFlightId() { return targetFlightId; }
    public void setTargetFlightId(Long targetFlightId) { this.targetFlightId = targetFlightId; }

    public List<Long> getSeatIds() { return seatIds; }
    public void setSeatIds(List<Long> seatIds) { this.seatIds = seatIds; }
}
