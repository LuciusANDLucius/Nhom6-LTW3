package com.example.bookingservice.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import jakarta.persistence.*;

@Entity
@Table(name = "passengers")
public class Passenger {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long bookingId;

    private String fullName;

    private String idNumber;

    @Column(nullable = true)
    private Long seatId;

    @Column(length = 10, nullable = true)
    private String seatNumber;

    private static final Pattern BAGGAGE_KG = Pattern.compile("baggage=(\\d+)kg");
    public static final String ADULT = "ADULT";
    public static final String CHILD = "CHILD";
    public static final String INFANT = "INFANT";

    @Column(length = 10, nullable = true)
    private String passengerType;    // null = đơn cũ, coi là người lớn

    @Column(length = 10, nullable = true)
    private String gender;

    private java.time.LocalDate dateOfBirth;

    private String guardianName;     // chỉ em bé: người lớn đi kèm

    private String servicesDetail;

    @Column(name = "special_service_code", length = 20)
    private String specialServiceCode = "NONE";

    @Column(name = "special_service_note", length = 255)
    private String specialServiceNote;

    @Column(name = "pregnant_weeks")
    private Integer pregnantWeeks;

    @Column(name = "extra_seat_count")
    private Integer extraSeatCount = 0;

    @Column(name = "pet_count")
    private Integer petCount = 0;

    public Passenger() {}

    public String getPassengerType() { return passengerType == null ? ADULT : passengerType; }
    public void setPassengerType(String passengerType) { this.passengerType = passengerType; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public java.time.LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(java.time.LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
    public String getGuardianName() { return guardianName; }
    public void setGuardianName(String guardianName) { this.guardianName = guardianName; }
    public String getServicesDetail() { return servicesDetail; }
    public void setServicesDetail(String servicesDetail) { this.servicesDetail = servicesDetail; }
    public String getSpecialServiceCode() {
        return (specialServiceCode == null || specialServiceCode.isBlank()) ? "NONE" : specialServiceCode;
    }
    public void setSpecialServiceCode(String specialServiceCode) { this.specialServiceCode = specialServiceCode; }
    public String getSpecialServiceNote() { return specialServiceNote; }
    public void setSpecialServiceNote(String specialServiceNote) { this.specialServiceNote = specialServiceNote; }
    public Integer getPregnantWeeks() { return pregnantWeeks; }
    public void setPregnantWeeks(Integer pregnantWeeks) { this.pregnantWeeks = pregnantWeeks; }
    public int getExtraSeatCount() { return extraSeatCount == null ? 0 : Math.max(0, extraSeatCount); }
    public void setExtraSeatCount(Integer extraSeatCount) { this.extraSeatCount = extraSeatCount; }
    public int getPetCount() { return petCount == null ? 0 : Math.max(0, petCount); }
    public void setPetCount(Integer petCount) { this.petCount = petCount; }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getBookingId() { return bookingId; }
    public void setBookingId(Long bookingId) { this.bookingId = bookingId; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getIdNumber() { return idNumber; }
    public void setIdNumber(String idNumber) { this.idNumber = idNumber; }

    public Long getSeatId() { return seatId; }
    public void setSeatId(Long seatId) { this.seatId = seatId; }

    public String getSeatNumber() { return seatNumber; }
    public void setSeatNumber(String seatNumber) { this.seatNumber = seatNumber; }

    // Gói hành lý ký gửi đã mua (kg), đọc từ servicesDetail, ví dụ "baggage=20kg; insurance"
    @JsonIgnore
    public int getPurchasedBaggageKg() {
        if (servicesDetail == null) return 0;
        Matcher m = BAGGAGE_KG.matcher(servicesDetail);
        return m.find() ? Integer.parseInt(m.group(1)) : 0;
    }
}
