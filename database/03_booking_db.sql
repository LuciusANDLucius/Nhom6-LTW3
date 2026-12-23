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
    voucher_code                 VARCHAR(30)   NULL,
    discount_amount              DECIMAL(12,0) NOT NULL DEFAULT 0,
    contact_email                VARCHAR(100),
    contact_phone                VARCHAR(20),
    total_price                  DECIMAL(12,0) NOT NULL,
    status                       VARCHAR(30)   NOT NULL DEFAULT 'PENDING_PAYMENT', -- PENDING_PAYMENT | CONFIRMED | EXCHANGED | EXPIRED | CANCELLED | CANCELLED_BY_AIRLINE | REFUND_PENDING | REFUNDED
    hold_expires_at              DATETIME,                 -- hạn giữ chỗ 10 phút chờ thanh toán
    paid_at                      DATETIME,
    payment_method               VARCHAR(30),
    payment_reference            VARCHAR(50),
    refund_amount                DECIMAL(12,0),
    refunded_at                  DATETIME,
    refund_reference             VARCHAR(60),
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
    id                   BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_id           BIGINT        NOT NULL,
    full_name            VARCHAR(100)  NOT NULL,
    id_number            VARCHAR(20)   NOT NULL,     -- CCCD hoặc passport / giấy khai sinh
    passenger_type       VARCHAR(16)   NOT NULL DEFAULT 'ADULT', -- ADULT | CHILD | INFANT
    date_of_birth        DATE          NULL,
    special_service_code VARCHAR(20)   NOT NULL DEFAULT 'NONE',  -- NONE | WCHR | WCHS | WCHC | BLND | DEAF | EXST | PREG | MEDA | UMNR | YPTA | PETC | SKYM
    special_service_note VARCHAR(255)  NULL,
    pregnant_weeks       INT           NULL,
    extra_seat_count     INT           NOT NULL DEFAULT 0,
    pet_count            INT           NOT NULL DEFAULT 0,
    ticket_price         DECIMAL(12,0) NULL,
    seat_id              BIGINT        NULL,         -- id ghế từ flight-service (NULL nếu khách chọn ghế lúc Check-in hoặc INF ngồi lòng)
    seat_number          VARCHAR(10)   NULL,
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
);

CREATE TABLE IF NOT EXISTS vouchers (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    code                VARCHAR(30)   NOT NULL UNIQUE,       -- VD: VIVU10, VIVU0DONG
    description         VARCHAR(255),
    discount_type       VARCHAR(20)   NOT NULL,              -- PERCENT | FIXED
    discount_value      DECIMAL(12,0) NOT NULL,              -- % giảm hoặc số tiền VND
    max_discount_amount DECIMAL(12,0) NULL,                  -- Trần giảm tối đa (cho PERCENT)
    min_order_amount    DECIMAL(12,0) NOT NULL DEFAULT 0,    -- Giá trị đơn tối thiểu
    usage_limit         INT           NULL,                  -- Tổng lượt toàn sàn (NULL = không giới hạn)
    used_count          INT           NOT NULL DEFAULT 0,
    per_user_limit      INT           NOT NULL DEFAULT 1,    -- Số lượt tối đa mỗi user
    start_at            DATETIME      NOT NULL,
    end_at              DATETIME      NOT NULL,
    active              BIT(1)        NOT NULL DEFAULT 1,
    created_at          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS voucher_usages (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    voucher_id      BIGINT        NOT NULL,
    user_id         BIGINT        NOT NULL,
    booking_id      BIGINT        NOT NULL UNIQUE,
    discount_amount DECIMAL(12,0) NOT NULL,
    status          VARCHAR(20)   NOT NULL DEFAULT 'USED',   -- USED | RELEASED
    used_at         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (voucher_id) REFERENCES vouchers(id),
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
);
