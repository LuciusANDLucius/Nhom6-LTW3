package com.example.bookingservice.dto;

import com.example.bookingservice.model.Booking;
import com.example.bookingservice.model.Passenger;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

// Đơn đặt vé kèm danh sách hành khách, hạn giữ chỗ 10 phút và chính sách đổi vé trả về cho client
public class BookingDTO {
    private Long id;
    private String bookingCode;
    private Long userId;
    private Long flightId;
    private String flightNumber;
    private String departureCode;
    private String arrivalCode;
    private LocalDateTime departureTime;
    private LocalDateTime arrivalTime;
    private String fareClass;
    private BigDecimal baseTicketPrice;
    private BigDecimal serviceFeeAmount;
    private BigDecimal airportFeeAmount;
    private BigDecimal taxAmount;
    private BigDecimal servicesAmount;
    private String voucherCode;
    private BigDecimal discountAmount;
    private String contactEmail;
    private String contactPhone;
    private BigDecimal totalPrice;
    private String status;
    private LocalDateTime holdExpiresAt;
    private long holdRemainingSeconds;
    private LocalDateTime paidAt;
    private String paymentMethod;
    private String paymentReference;
    private BigDecimal refundAmount;
    private LocalDateTime refundedAt;
    private String refundReference;
    private String cancelReason;
    private boolean exchangeEligible;
    private LocalDateTime exchangeDeadline;
    private String exchangePolicy;
    private Long exchangedFromFlightId;
    private String exchangedFromFlightNumber;
    private LocalDateTime exchangedFromDepartureTime;
    private LocalDateTime exchangedAt;
    private LocalDateTime createdAt;
    private List<Passenger> passengers;

    public static BookingDTO of(Booking b, List<Passenger> passengers) {
        BookingDTO dto = new BookingDTO();
        dto.id = b.getId();
        dto.bookingCode = b.getBookingCode();
        dto.userId = b.getUserId();
        dto.flightId = b.getFlightId();
        dto.flightNumber = b.getFlightNumber();
        dto.departureCode = b.getDepartureCode();
        dto.arrivalCode = b.getArrivalCode();
        dto.departureTime = b.getDepartureTime();
        dto.arrivalTime = b.getArrivalTime();
        dto.fareClass = b.getFareClass();
        dto.baseTicketPrice = b.getBaseTicketPrice();
        dto.serviceFeeAmount = b.getServiceFeeAmount();
        dto.airportFeeAmount = b.getAirportFeeAmount();
        dto.taxAmount = b.getTaxAmount();
        dto.servicesAmount = b.getServicesAmount();
        dto.voucherCode = b.getVoucherCode();
        dto.discountAmount = b.getDiscountAmount() != null ? b.getDiscountAmount() : BigDecimal.ZERO;
        dto.contactEmail = b.getContactEmail();
        dto.contactPhone = b.getContactPhone();
        dto.totalPrice = b.getTotalPrice();
        dto.status = b.getStatus();
        dto.holdExpiresAt = b.getHoldExpiresAt();
        if ("PENDING_PAYMENT".equals(b.getStatus()) && b.getHoldExpiresAt() != null) {
            long secs = Duration.between(LocalDateTime.now(), b.getHoldExpiresAt()).getSeconds();
            dto.holdRemainingSeconds = Math.max(0L, secs);
        } else {
            dto.holdRemainingSeconds = 0L;
        }
        dto.paidAt = b.getPaidAt();
        dto.paymentMethod = b.getPaymentMethod();
        dto.paymentReference = b.getPaymentReference();
        dto.refundAmount = b.getRefundAmount();
        dto.refundedAt = b.getRefundedAt();
        dto.refundReference = b.getRefundReference();
        dto.cancelReason = b.getCancelReason();
        dto.exchangeEligible = b.isExchangeEligible();
        dto.exchangeDeadline = b.getExchangeDeadline();
        dto.exchangePolicy = b.getExchangePolicy();
        dto.exchangedFromFlightId = b.getExchangedFromFlightId();
        dto.exchangedFromFlightNumber = b.getExchangedFromFlightNumber();
        dto.exchangedFromDepartureTime = b.getExchangedFromDepartureTime();
        dto.exchangedAt = b.getExchangedAt();
        dto.createdAt = b.getCreatedAt();
        dto.passengers = passengers;
        return dto;
    }

    public Long getId() { return id; }
    public String getBookingCode() { return bookingCode; }
    public Long getUserId() { return userId; }
    public Long getFlightId() { return flightId; }
    public String getFlightNumber() { return flightNumber; }
    public String getDepartureCode() { return departureCode; }
    public String getArrivalCode() { return arrivalCode; }
    public LocalDateTime getDepartureTime() { return departureTime; }
    public LocalDateTime getArrivalTime() { return arrivalTime; }
    public String getFareClass() { return fareClass; }
    public BigDecimal getBaseTicketPrice() { return baseTicketPrice; }
    public BigDecimal getServiceFeeAmount() { return serviceFeeAmount; }
    public BigDecimal getAirportFeeAmount() { return airportFeeAmount; }
    public BigDecimal getTaxAmount() { return taxAmount; }
    public BigDecimal getServicesAmount() { return servicesAmount; }
    public String getVoucherCode() { return voucherCode; }
    public BigDecimal getDiscountAmount() { return discountAmount; }
    public String getContactEmail() { return contactEmail; }
    public String getContactPhone() { return contactPhone; }
    public BigDecimal getTotalPrice() { return totalPrice; }
    public String getStatus() { return status; }
    public LocalDateTime getHoldExpiresAt() { return holdExpiresAt; }
    public long getHoldRemainingSeconds() { return holdRemainingSeconds; }
    public LocalDateTime getPaidAt() { return paidAt; }
    public String getPaymentMethod() { return paymentMethod; }
    public String getPaymentReference() { return paymentReference; }
    public BigDecimal getRefundAmount() { return refundAmount; }
    public LocalDateTime getRefundedAt() { return refundedAt; }
    public String getRefundReference() { return refundReference; }
    public String getCancelReason() { return cancelReason; }
    public boolean isExchangeEligible() { return exchangeEligible; }
    public LocalDateTime getExchangeDeadline() { return exchangeDeadline; }
    public String getExchangePolicy() { return exchangePolicy; }
    public Long getExchangedFromFlightId() { return exchangedFromFlightId; }
    public String getExchangedFromFlightNumber() { return exchangedFromFlightNumber; }
    public LocalDateTime getExchangedFromDepartureTime() { return exchangedFromDepartureTime; }
    public LocalDateTime getExchangedAt() { return exchangedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public List<Passenger> getPassengers() { return passengers; }
}
