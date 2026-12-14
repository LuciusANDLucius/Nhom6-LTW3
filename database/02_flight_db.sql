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
    price                DECIMAL(12,0) NOT NULL,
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

-- Dữ liệu mẫu để demo
INSERT INTO airports (code, name, city) VALUES
 ('SGN', 'Sân bay Tân Sơn Nhất', 'TP. Hồ Chí Minh'),
 ('HAN', 'Sân bay Nội Bài', 'Hà Nội'),
 ('DAD', 'Sân bay Đà Nẵng', 'Đà Nẵng'),
 ('PQC', 'Sân bay Phú Quốc', 'Phú Quốc');

-- Chuyến bay và ghế KHÔNG tạo ở đây: flight-service đồng bộ từ airline-api (hoặc dữ liệu mẫu dự phòng) khi khởi động.
