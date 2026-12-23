-- Database của flight-service
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS flight_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE flight_db;

CREATE TABLE IF NOT EXISTS airports (
    id   BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(3)   NOT NULL UNIQUE,   -- SGN, HAN...
    name VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS flights (
    id                   BIGINT AUTO_INCREMENT PRIMARY KEY,
    external_id          VARCHAR(30),
    flight_number        VARCHAR(10)   NOT NULL,
    airline              VARCHAR(50)   NOT NULL,
    departure_airport_id BIGINT        NOT NULL,
    arrival_airport_id   BIGINT        NOT NULL,
    departure_time       DATETIME      NOT NULL,
    arrival_time         DATETIME      NOT NULL,
    price                DECIMAL(12,0) NOT NULL,  -- giá bán chính thức do SÀN quyết định
    airline_base_fare    DECIMAL(12,0),           -- giá gốc đồng bộ từ hãng bay
    platform_price       DECIMAL(12,0),           -- giá riêng do admin sàn ấn định (NULL = dùng công thức chung của sàn)
    status               VARCHAR(20)   NOT NULL DEFAULT 'SCHEDULED', -- SCHEDULED | DELAYED | CANCELLED
    status_reason        VARCHAR(255),
    source               VARCHAR(20),                                -- AIRLINE_API | SCENARIO
    aircraft_code        VARCHAR(20),                                -- VN-A601...
    aircraft_type        VARCHAR(40),                                -- Airbus A321neo...
    leg_sequence         INT,
    gate                 VARCHAR(10),
    delay_minutes        INT           NOT NULL DEFAULT 0,
    operation_phase      VARCHAR(30)   NOT NULL DEFAULT 'SCHEDULED', -- SCHEDULED | REFUELING | BOARDING | PREPARING_TAKEOFF | DEPARTING | IN_FLIGHT | LANDED | CANCELLED
    operation_note       VARCHAR(255),
    FOREIGN KEY (departure_airport_id) REFERENCES airports(id),
    FOREIGN KEY (arrival_airport_id)   REFERENCES airports(id)
);

CREATE TABLE IF NOT EXISTS seats (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    flight_id   BIGINT      NOT NULL,
    seat_number VARCHAR(5)  NOT NULL,                      -- 12A
    seat_class  VARCHAR(20) NOT NULL DEFAULT 'ECONOMY',    -- ECONOMY | BUSINESS
    status      VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',  -- AVAILABLE | HELD | BOOKED
    UNIQUE (flight_id, seat_number),
    FOREIGN KEY (flight_id) REFERENCES flights(id)
);

CREATE TABLE IF NOT EXISTS pricing_policy (
    id                   BIGINT        PRIMARY KEY,
    markup_percent       DECIMAL(5,2)  NOT NULL DEFAULT 5.00,    -- % điều chỉnh giá bán của sàn so với giá gốc hãng
    platform_service_fee DECIMAL(12,0) NOT NULL DEFAULT 120000,  -- phí dịch vụ xuất vé của sàn / khách
    airport_fee          DECIMAL(12,0) NOT NULL DEFAULT 250000,  -- phí sân bay & soi chiếu an ninh / khách
    admin_fee            DECIMAL(12,0) NOT NULL DEFAULT 80000,   -- phí quản trị hệ thống / khách
    vat_rate             DECIMAL(5,2)  NOT NULL DEFAULT 10.00,   -- thuế VAT (%)
    updated_at           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO pricing_policy (id, markup_percent, platform_service_fee, airport_fee, admin_fee, vat_rate)
VALUES (1, 5.00, 120000, 250000, 80000, 10.00);

-- Danh mục 8 sân bay nội địa trọng điểm Việt Nam
INSERT IGNORE INTO airports (code, name, city) VALUES
 ('SGN', 'Sân bay Quốc tế Tân Sơn Nhất', 'TP. Hồ Chí Minh'),
 ('HAN', 'Sân bay Quốc tế Nội Bài', 'Hà Nội'),
 ('DAD', 'Sân bay Quốc tế Đà Nẵng', 'Đà Nẵng'),
 ('PQC', 'Sân bay Quốc tế Phú Quốc', 'Phú Quốc'),
 ('CXR', 'Sân bay Quốc tế Cam Ranh', 'Nha Trang'),
 ('DLI', 'Sân bay Liên Khương', 'Đà Lạt'),
 ('HPH', 'Sân bay Quốc tế Cát Bi', 'Hải Phòng'),
 ('VCA', 'Sân bay Quốc tế Cần Thơ', 'Cần Thơ');

-- Chuyến bay và ghế KHÔNG tạo ở đây: flight-service đồng bộ từ airline-api (hoặc dữ liệu mẫu dự phòng) khi khởi động.
