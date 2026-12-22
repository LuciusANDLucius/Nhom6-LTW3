package com.example.bookingservice.dto;

import java.time.LocalDate;
import java.util.List;

// Dữ liệu client gửi lên khi đặt vé
public class BookingRequest {
    private Long flightId;
    private String fareClass;        // business | premium | deluxe | eco
    private String promoCode;        // có mã khuyến mại thì giảm 10%
    // Khách chỉ gửi lựa chọn, giá do sàn tính (xem ServiceCatalog)
    private String baggageId;        // none | 20kg | 30kg | 40kg
    private List<String> extraIds;   // meal-pho | meal-chicken | priority
    private boolean travelSafe;      // bảo hiểm chuyến bay
    private String contactEmail;
    private String contactPhone;
    private List<PassengerRequest> passengers;

    public String getFareClass() { return fareClass; }
    public void setFareClass(String fareClass) { this.fareClass = fareClass; }

    public String getPromoCode() { return promoCode; }
    public void setPromoCode(String promoCode) { this.promoCode = promoCode; }

    public String getBaggageId() { return baggageId; }
    public void setBaggageId(String baggageId) { this.baggageId = baggageId; }
    public List<String> getExtraIds() { return extraIds; }
    public void setExtraIds(List<String> extraIds) { this.extraIds = extraIds; }
    public boolean isTravelSafe() { return travelSafe; }
    public void setTravelSafe(boolean travelSafe) { this.travelSafe = travelSafe; }

    public String getContactEmail() { return contactEmail; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }

    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }

    public Long getFlightId() { return flightId; }
    public void setFlightId(Long flightId) { this.flightId = flightId; }

    public List<PassengerRequest> getPassengers() { return passengers; }
    public void setPassengers(List<PassengerRequest> passengers) { this.passengers = passengers; }

    public static class PassengerRequest {
        private String fullName;
        private String idNumber;
        private Long seatId;
        private String type;             // ADULT (mặc định) | CHILD | INFANT
        private String gender;
        private LocalDate dateOfBirth;
        private Integer guardianIndex;   // em bé: vị trí (từ 0) của người lớn đi kèm trong danh sách
        // Dịch vụ của riêng hành khách này; để trống thì lấy lựa chọn chung của đơn
        private String baggageId;
        private List<String> extraIds;
        private Boolean travelSafe;

        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public String getGender() { return gender; }
        public void setGender(String gender) { this.gender = gender; }
        public LocalDate getDateOfBirth() { return dateOfBirth; }
        public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
        public Integer getGuardianIndex() { return guardianIndex; }
        public void setGuardianIndex(Integer guardianIndex) { this.guardianIndex = guardianIndex; }
        public String getBaggageId() { return baggageId; }
        public void setBaggageId(String baggageId) { this.baggageId = baggageId; }
        public List<String> getExtraIds() { return extraIds; }
        public void setExtraIds(List<String> extraIds) { this.extraIds = extraIds; }
        public Boolean getTravelSafe() { return travelSafe; }
        public void setTravelSafe(Boolean travelSafe) { this.travelSafe = travelSafe; }

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }

        public String getIdNumber() { return idNumber; }
        public void setIdNumber(String idNumber) { this.idNumber = idNumber; }

        public Long getSeatId() { return seatId; }
        public void setSeatId(Long seatId) { this.seatId = seatId; }
    }
}
