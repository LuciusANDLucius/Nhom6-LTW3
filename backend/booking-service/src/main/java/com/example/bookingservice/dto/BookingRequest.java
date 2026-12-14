package com.example.bookingservice.dto;

import java.util.List;

// Dữ liệu client gửi lên khi đặt vé
public class BookingRequest {
    private Long flightId;
    private String fareClass;        // business | premium | deluxe | eco
    private String promoCode;        // có mã khuyến mại thì giảm 10%
    private Long servicesAmount;     // tổng tiền ghế, hành lý, suất ăn, bảo hiểm do client chọn
    private String contactEmail;
    private String contactPhone;
    private List<PassengerRequest> passengers;

    public String getFareClass() { return fareClass; }
    public void setFareClass(String fareClass) { this.fareClass = fareClass; }

    public String getPromoCode() { return promoCode; }
    public void setPromoCode(String promoCode) { this.promoCode = promoCode; }

    public Long getServicesAmount() { return servicesAmount; }
    public void setServicesAmount(Long servicesAmount) { this.servicesAmount = servicesAmount; }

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

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }

        public String getIdNumber() { return idNumber; }
        public void setIdNumber(String idNumber) { this.idNumber = idNumber; }

        public Long getSeatId() { return seatId; }
        public void setSeatId(Long seatId) { this.seatId = seatId; }
    }
}
