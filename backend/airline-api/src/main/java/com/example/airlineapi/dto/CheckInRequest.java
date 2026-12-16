package com.example.airlineapi.dto;

// Body dùng cho hành khách check-in trực tuyến (/v1/checkin) và nhân viên quầy DCS (/v1/admin/checkins/counter)
public class CheckInRequest {
    private String bookingCode;
    private String lastName;                  // Họ hoặc tên hành khách để xác thực vé (Online)
    private String idNumber;                  // tùy chọn: CCCD/passport của hành khách cụ thể
    private Long checkinRecordId;             // tùy chọn: chỉ định 1 hành khách trong đơn
    private Integer checkedBaggageCount;      // tùy chọn: số kiện hành lý ký gửi (mặc định 0)
    private Double checkedBaggageWeightKg;    // tùy chọn: tổng cân nặng hành lý ký gửi (kg)
    private String specialServiceCode;        // tùy chọn: NONE | WCHR | UMNR | PREG
    private String seatNumber;                // tùy chọn: ghế khách/nhân viên chọn khi làm thủ tục Check-in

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

    public Double getCheckedBaggageWeightKg() { return checkedBaggageWeightKg; }
    public void setCheckedBaggageWeightKg(Double checkedBaggageWeightKg) { this.checkedBaggageWeightKg = checkedBaggageWeightKg; }

    public String getSpecialServiceCode() { return specialServiceCode; }
    public void setSpecialServiceCode(String specialServiceCode) { this.specialServiceCode = specialServiceCode; }

    public String getSeatNumber() { return seatNumber; }
    public void setSeatNumber(String seatNumber) { this.seatNumber = seatNumber; }
}
