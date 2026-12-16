-- Database của booking-service
-- user_id, flight_id, seat_id chỉ lưu id, KHÔNG tạo FK chéo database
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS booking_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE booking_db;

CREATE TABLE IF NOT EXISTS bookings (
    id                           BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_code                 VARCHAR(10)   NOT NULL UNIQUE,
    user_id                      BIGINT        NOT NULL,   -- id từ user-service
    flight_id                    BIGINT        NOT NULL,   -- id từ flight-service
    -- thông tin chuyến bay lưu lại lúc đặt để hiển thị lịch sử
    flight_number                VARCHAR(10),
    departure_code               VARCHAR(3),
    arrival_code                 VARCHAR(3),
    departure_time               DATETIME,
    arrival_time                 DATETIME,
    fare_class                   VARCHAR(20),              -- business | premium | deluxe | eco
    base_ticket_price            DECIMAL(12,0),            -- giá vé sàn theo hạng (đã giảm nếu có mã)
    service_fee_amount           DECIMAL(12,0),            -- phí dịch vụ sàn + phí quản trị
    airport_fee_amount           DECIMAL(12,0),            -- phí sân bay & soi chiếu an ninh
    tax_amount                   DECIMAL(12,0),            -- thuế VAT
    services_amount              DECIMAL(12,0) NOT NULL DEFAULT 0,
    contact_email                VARCHAR(100),
    contact_phone                VARCHAR(20),
    total_price                  DECIMAL(12,0) NOT NULL,
    status                       VARCHAR(30)   NOT NULL DEFAULT 'PENDING_PAYMENT', -- PENDING_PAYMENT | CONFIRMED | EXPIRED | CANCELLED | CANCELLED_BY_AIRLINE
    hold_expires_at              DATETIME,                 -- hạn giữ chỗ 10 phút chờ thanh toán
    paid_at                      DATETIME,
    payment_method               VARCHAR(30),
    payment_reference            VARCHAR(50),
    refund_amount                DECIMAL(12,0),
    cancel_reason                VARCHAR(255),
    exchange_eligible            BIT(1)        NOT NULL DEFAULT 0,
    exchange_deadline            DATETIME,
    exchange_policy              VARCHAR(255),
    exchanged_from_flight_id     BIGINT,
    exchanged_from_flight_number VARCHAR(10),
    exchanged_from_departure_time DATETIME,
    exchanged_at                 DATETIME,
    created_at                   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS passengers (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_id  BIGINT       NOT NULL,
    full_name   VARCHAR(100) NOT NULL,
    id_number   VARCHAR(20)  NOT NULL,     -- CCCD hoặc passport
    seat_id     BIGINT       NULL,         -- id ghế từ flight-service (NULL nếu khách chọn ghế lúc Check-in)
    seat_number VARCHAR(10)  NULL,
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
);
