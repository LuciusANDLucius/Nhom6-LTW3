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
        // 11 dịch vụ hỗ trợ đặc biệt (SSR) của Vi Vu Air
        private String specialServiceCode;  // NONE | WCHR | WCHS | WCHC | BLND | DEAF | EXST | PREG | MEDA | UMNR | YPTA | PETC | SKYM
        private String specialServiceNote;
        private Integer pregnantWeeks;
        private Boolean pregnantCertConfirmed;
        private Boolean medicalCertConfirmed;
        private Boolean selfReliantConfirmed;
        private Boolean guardianFormConfirmed;
        private Boolean noCabinLiftAccepted;
        private Boolean guideDog;
        private Integer extraSeatCount;
        private Integer petCount;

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
        public String getSpecialServiceCode() { return specialServiceCode; }
        public void setSpecialServiceCode(String specialServiceCode) { this.specialServiceCode = specialServiceCode; }
        public String getSpecialServiceNote() { return specialServiceNote; }
        public void setSpecialServiceNote(String specialServiceNote) { this.specialServiceNote = specialServiceNote; }
        public Integer getPregnantWeeks() { return pregnantWeeks; }
        public void setPregnantWeeks(Integer pregnantWeeks) { this.pregnantWeeks = pregnantWeeks; }
        public Boolean getPregnantCertConfirmed() { return pregnantCertConfirmed; }
        public void setPregnantCertConfirmed(Boolean pregnantCertConfirmed) { this.pregnantCertConfirmed = pregnantCertConfirmed; }
        public Boolean getMedicalCertConfirmed() { return medicalCertConfirmed; }
        public void setMedicalCertConfirmed(Boolean medicalCertConfirmed) { this.medicalCertConfirmed = medicalCertConfirmed; }
        public Boolean getSelfReliantConfirmed() { return selfReliantConfirmed; }
        public void setSelfReliantConfirmed(Boolean selfReliantConfirmed) { this.selfReliantConfirmed = selfReliantConfirmed; }
        public Boolean getGuardianFormConfirmed() { return guardianFormConfirmed; }
        public void setGuardianFormConfirmed(Boolean guardianFormConfirmed) { this.guardianFormConfirmed = guardianFormConfirmed; }
        public Boolean getNoCabinLiftAccepted() { return noCabinLiftAccepted; }
        public void setNoCabinLiftAccepted(Boolean noCabinLiftAccepted) { this.noCabinLiftAccepted = noCabinLiftAccepted; }
        public Boolean getGuideDog() { return guideDog; }
        public void setGuideDog(Boolean guideDog) { this.guideDog = guideDog; }
        public Integer getExtraSeatCount() { return extraSeatCount; }
        public void setExtraSeatCount(Integer extraSeatCount) { this.extraSeatCount = extraSeatCount; }
        public Integer getPetCount() { return petCount; }
        public void setPetCount(Integer petCount) { this.petCount = petCount; }

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }

        public String getIdNumber() { return idNumber; }
        public void setIdNumber(String idNumber) { this.idNumber = idNumber; }

        public Long getSeatId() { return seatId; }
        public void setSeatId(Long seatId) { this.seatId = seatId; }
    }
}
