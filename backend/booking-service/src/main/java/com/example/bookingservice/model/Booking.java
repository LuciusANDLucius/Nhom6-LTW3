package com.example.bookingservice.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String bookingCode;

    private Long userId;

    private Long flightId;

    // Lưu lại thông tin chuyến bay lúc đặt để hiển thị lịch sử mà không phải gọi lại flight-service
    private String flightNumber;
    private String departureCode;
    private String arrivalCode;
    private LocalDateTime departureTime;
    private LocalDateTime arrivalTime;

    private String fareClass;

    private BigDecimal servicesAmount;


    // Bảng kê giá vé + phí + thuế do SÀN quyết định
    @Column(name = "base_ticket_price")
    private BigDecimal baseTicketPrice;

    @Column(name = "service_fee_amount")
    private BigDecimal serviceFeeAmount;

    @Column(name = "airport_fee_amount")
    private BigDecimal airportFeeAmount;

    @Column(name = "tax_amount")
    private BigDecimal taxAmount;

    @Column(name = "voucher_code", length = 30)
    private String voucherCode;

    @Column(name = "discount_amount")
    private BigDecimal discountAmount = BigDecimal.ZERO;

    private String contactEmail;

    private String contactPhone;

    private BigDecimal totalPrice;

    // PENDING_PAYMENT | CONFIRMED | EXCHANGED | EXPIRED | CANCELLED | CANCELLED_BY_AIRLINE | REFUND_PENDING | REFUNDED
    @Column(length = 30)
    private String status;

    // Giữ chỗ 10 phút chờ thanh toán
    @Column(name = "hold_expires_at")
    private LocalDateTime holdExpiresAt;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "payment_method", length = 30)
    private String paymentMethod;

    @Column(name = "payment_reference", length = 50)
    private String paymentReference;

    private BigDecimal refundAmount;

    @Column(name = "refunded_at")
    private LocalDateTime refundedAt;

    @Column(name = "refund_reference", length = 60)
    private String refundReference;

    @Column(length = 255)
    private String cancelReason;

    // Chính sách đổi vé cùng tuyến sang ngày khác khi chuyến bay bị hãng hủy
    @Column(name = "exchange_eligible")
    private Boolean exchangeEligible = false;

    @Column(name = "exchange_deadline")
    private LocalDateTime exchangeDeadline;

    @Column(name = "exchange_policy", length = 255)
    private String exchangePolicy;

    @Column(name = "exchanged_from_flight_id")
    private Long exchangedFromFlightId;

    @Column(name = "exchanged_from_flight_number", length = 10)
    private String exchangedFromFlightNumber;

    @Column(name = "exchanged_from_departure_time")
    private LocalDateTime exchangedFromDepartureTime;

    @Column(name = "exchanged_at")
    private LocalDateTime exchangedAt;

    // Giờ bay đã được nhắc: chuyến dời hẳn sang ngày khác thì nhắc lại
    @Column(name = "reminded_departure")
    private LocalDateTime remindedDeparture;

    @Column(name = "created_at", insertable = false, updatable = false) // DB tự điền giờ tạo
    private LocalDateTime createdAt;

    public Booking() {}

    public LocalDateTime getRemindedDeparture() { return remindedDeparture; }
    public void setRemindedDeparture(LocalDateTime remindedDeparture) { this.remindedDeparture = remindedDeparture; }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getBookingCode() { return bookingCode; }
    public void setBookingCode(String bookingCode) { this.bookingCode = bookingCode; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public Long getFlightId() { return flightId; }
    public void setFlightId(Long flightId) { this.flightId = flightId; }

    public String getFlightNumber() { return flightNumber; }
    public void setFlightNumber(String flightNumber) { this.flightNumber = flightNumber; }

    public String getDepartureCode() { return departureCode; }
    public void setDepartureCode(String departureCode) { this.departureCode = departureCode; }

    public String getArrivalCode() { return arrivalCode; }
    public void setArrivalCode(String arrivalCode) { this.arrivalCode = arrivalCode; }

    public LocalDateTime getDepartureTime() { return departureTime; }
    public void setDepartureTime(LocalDateTime departureTime) { this.departureTime = departureTime; }

    public LocalDateTime getArrivalTime() { return arrivalTime; }
    public void setArrivalTime(LocalDateTime arrivalTime) { this.arrivalTime = arrivalTime; }

    public String getFareClass() { return fareClass; }
    public void setFareClass(String fareClass) { this.fareClass = fareClass; }


    public BigDecimal getServicesAmount() { return servicesAmount; }
    public void setServicesAmount(BigDecimal servicesAmount) { this.servicesAmount = servicesAmount; }

    public BigDecimal getBaseTicketPrice() { return baseTicketPrice; }
    public void setBaseTicketPrice(BigDecimal baseTicketPrice) { this.baseTicketPrice = baseTicketPrice; }

    public BigDecimal getServiceFeeAmount() { return serviceFeeAmount; }
    public void setServiceFeeAmount(BigDecimal serviceFeeAmount) { this.serviceFeeAmount = serviceFeeAmount; }

    public BigDecimal getAirportFeeAmount() { return airportFeeAmount; }
    public void setAirportFeeAmount(BigDecimal airportFeeAmount) { this.airportFeeAmount = airportFeeAmount; }

    public BigDecimal getTaxAmount() { return taxAmount; }
    public void setTaxAmount(BigDecimal taxAmount) { this.taxAmount = taxAmount; }

    public String getVoucherCode() { return voucherCode; }
    public void setVoucherCode(String voucherCode) { this.voucherCode = voucherCode; }

    public BigDecimal getDiscountAmount() { return discountAmount; }
    public void setDiscountAmount(BigDecimal discountAmount) { this.discountAmount = discountAmount; }

    public String getContactEmail() { return contactEmail; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }

    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }

    public BigDecimal getTotalPrice() { return totalPrice; }
    public void setTotalPrice(BigDecimal totalPrice) { this.totalPrice = totalPrice; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getHoldExpiresAt() { return holdExpiresAt; }
    public void setHoldExpiresAt(LocalDateTime holdExpiresAt) { this.holdExpiresAt = holdExpiresAt; }

    public LocalDateTime getPaidAt() { return paidAt; }
    public void setPaidAt(LocalDateTime paidAt) { this.paidAt = paidAt; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getPaymentReference() { return paymentReference; }
    public void setPaymentReference(String paymentReference) { this.paymentReference = paymentReference; }

    public BigDecimal getRefundAmount() { return refundAmount; }
    public void setRefundAmount(BigDecimal refundAmount) { this.refundAmount = refundAmount; }

    public LocalDateTime getRefundedAt() { return refundedAt; }
    public void setRefundedAt(LocalDateTime refundedAt) { this.refundedAt = refundedAt; }

    public String getRefundReference() { return refundReference; }
    public void setRefundReference(String refundReference) { this.refundReference = refundReference; }

    public String getCancelReason() { return cancelReason; }
    public void setCancelReason(String cancelReason) { this.cancelReason = cancelReason; }

    public boolean isExchangeEligible() { return Boolean.TRUE.equals(exchangeEligible); }
    public void setExchangeEligible(Boolean exchangeEligible) { this.exchangeEligible = Boolean.TRUE.equals(exchangeEligible); }

    public LocalDateTime getExchangeDeadline() { return exchangeDeadline; }
    public void setExchangeDeadline(LocalDateTime exchangeDeadline) { this.exchangeDeadline = exchangeDeadline; }

    public String getExchangePolicy() { return exchangePolicy; }
    public void setExchangePolicy(String exchangePolicy) { this.exchangePolicy = exchangePolicy; }

    public Long getExchangedFromFlightId() { return exchangedFromFlightId; }
    public void setExchangedFromFlightId(Long exchangedFromFlightId) { this.exchangedFromFlightId = exchangedFromFlightId; }

    public String getExchangedFromFlightNumber() { return exchangedFromFlightNumber; }
    public void setExchangedFromFlightNumber(String exchangedFromFlightNumber) { this.exchangedFromFlightNumber = exchangedFromFlightNumber; }

    public LocalDateTime getExchangedFromDepartureTime() { return exchangedFromDepartureTime; }
    public void setExchangedFromDepartureTime(LocalDateTime exchangedFromDepartureTime) { this.exchangedFromDepartureTime = exchangedFromDepartureTime; }

    public LocalDateTime getExchangedAt() { return exchangedAt; }
    public void setExchangedAt(LocalDateTime exchangedAt) { this.exchangedAt = exchangedAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
