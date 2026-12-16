package com.example.airlineapi.dto;

// Body dùng cho hành khách check-in trực tuyến tại hãng (POST /v1/checkin)
public class CheckInRequest {
    private String bookingCode;
    private String lastName;              // Họ hoặc tên hành khách để xác thực vé
    private String idNumber;              // tùy chọn: CCCD/passport của hành khách cụ thể
    private Long checkinRecordId;         // tùy chọn: chỉ định 1 hành khách trong đơn
    private Integer checkedBaggageCount;  // tùy chọn: số kiện hành lý ký gửi (mặc định 0)
    private String seatNumber;            // tùy chọn: ghế khách/nhân viên chọn khi làm thủ tục Check-in

    public String getBookingCode() { return bookingCode; }
    public void setBookingCode(String bookingCode) { this.bookingCode = bookingCode; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public String getIdNumber() { return idNumber; }
    public void setIdNumber(String idNumber) { this.idNumber = idNumber; }

    public Long getCheckinRecordId() { return checkinRecordId; }
    public void setCheckinRecordId(Long checkinRecordId) { this.checkinRecordId = checkinRecordId; }

    public Integer getCheckedBaggageCount() { return checkedBaggageCount; }
    public void setCheckedBaggageCount(Integer checkedBaggageCount) { this.checkedBaggageCount = checkedBaggageCount; }

    public String getSeatNumber() { return seatNumber; }
    public void setSeatNumber(String seatNumber) { this.seatNumber = seatNumber; }
}
