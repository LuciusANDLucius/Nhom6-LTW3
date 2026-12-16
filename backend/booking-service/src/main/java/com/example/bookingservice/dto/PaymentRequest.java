package com.example.bookingservice.dto;

// Body của POST /api/bookings/{id}/pay (thanh toán xác nhận đơn trong thời hạn giữ chỗ 10 phút)
public class PaymentRequest {
    private String paymentMethod;   // CARD | QR | BANK_TRANSFER | WALLET
    private String cardNumber;      // tùy chọn
    private String note;

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getCardNumber() { return cardNumber; }
    public void setCardNumber(String cardNumber) { this.cardNumber = cardNumber; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
