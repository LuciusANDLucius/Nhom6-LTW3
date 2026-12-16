-- Database của airline-api (hệ thống của hãng bay). Dữ liệu chuyến mẫu do airline-api tự nạp lúc khởi động tới 2027-02-10 (FlightSeeder).
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS airline_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE airline_db;

CREATE TABLE IF NOT EXISTS flights (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    flight_id               VARCHAR(30)   NOT NULL UNIQUE,  -- số hiệu + ngày bay gốc, VD: VV101-2026-12-14 (flight-service dùng làm externalId)
    flight_number           VARCHAR(10)   NOT NULL,
    airline                 VARCHAR(50)   NOT NULL,
    flight_date             DATE          NOT NULL,         -- ngày bay gốc, không đổi khi hãng dời giờ
    departure_airport       VARCHAR(3)    NOT NULL,         -- SGN, HAN...
    arrival_airport         VARCHAR(3)    NOT NULL,
    departure_time          DATETIME(6)   NOT NULL,
    arrival_time            DATETIME(6)   NOT NULL,
    original_departure_time DATETIME(6)   NOT NULL,         -- giờ đi theo lịch gốc, dùng khi khôi phục chuyến về đúng giờ
    base_fare               BIGINT        NOT NULL,         -- VND
    status                  VARCHAR(20)   NOT NULL DEFAULT 'SCHEDULED',  -- SCHEDULED | DELAYED | CANCELLED
    status_reason           VARCHAR(255),
    aircraft_code           VARCHAR(20),                    -- mã máy bay khai thác (VN-A601..VN-A606)
    aircraft_type           VARCHAR(40),                    -- loại máy bay (Airbus A321neo, Boeing 787-9...)
    leg_sequence            INT,                            -- thứ tự chặng hằng ngày của máy bay (1, 2, 3...)
    gate                    VARCHAR(10),                    -- cổng khởi hành
    delay_minutes           INT           NOT NULL DEFAULT 0,
    operation_phase         VARCHAR(30)   NOT NULL DEFAULT 'SCHEDULED',  -- SCHEDULED | REFUELING | BOARDING | PREPARING_TAKEOFF | DEPARTING | IN_FLIGHT | LANDED | CANCELLED
    operation_note          VARCHAR(255),
    operation_updated_at    DATETIME(6),
    operation_manual        BIT(1)        NOT NULL DEFAULT 0,
    source                  VARCHAR(20)   NOT NULL,         -- SEED (dữ liệu mẫu) | ADMIN (hãng tạo tay)
    created_at              DATETIME(6)   NOT NULL,
    updated_at              DATETIME(6)   NOT NULL,
    INDEX idx_flights_date (flight_date),
    INDEX idx_flights_number (flight_number),
    INDEX idx_flights_aircraft_date (aircraft_code, flight_date)
);

CREATE TABLE IF NOT EXISTS airline_users (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    email      VARCHAR(100) NOT NULL UNIQUE,
    password   VARCHAR(100) NOT NULL,              -- mã hóa BCrypt
    full_name  VARCHAR(100) NOT NULL,
    role       VARCHAR(20)  NOT NULL,              -- AIRLINE_ADMIN | FLIGHT_OPERATOR | CHECKIN_STAFF
    created_at DATETIME(6)  NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id        BIGINT AUTO_INCREMENT PRIMARY KEY,
    timestamp DATETIME(6)   NOT NULL,
    actor     VARCHAR(100)  NOT NULL,
    action    VARCHAR(30)   NOT NULL,  -- CREATE_FLIGHT | UPDATE_FLIGHT | CHANGE_STATUS | UPDATE_OPERATION | COUNTER_CHECKIN | BOARD_PASSENGER | CANCEL_CHECKIN | CONFIGURE_CHAOS
    target    VARCHAR(60)   NOT NULL,
    detail    VARCHAR(500)
);

CREATE TABLE IF NOT EXISTS airline_checkins (
    id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_code          VARCHAR(16)  NOT NULL,
    passenger_name        VARCHAR(100) NOT NULL,
    id_number             VARCHAR(20)  NOT NULL,
    flight_id             VARCHAR(30),
    flight_number         VARCHAR(10)  NOT NULL,
    flight_date           DATE         NOT NULL,
    departure_airport     VARCHAR(3)   NOT NULL,
    arrival_airport       VARCHAR(3)   NOT NULL,
    departure_time        DATETIME(6)  NOT NULL,
    seat_number           VARCHAR(5)   NOT NULL,
    fare_class            VARCHAR(20),
    ticket_status         VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',         -- ACTIVE | CANCELLED
    checkin_status        VARCHAR(20)  NOT NULL DEFAULT 'NOT_CHECKED_IN', -- NOT_CHECKED_IN | CHECKED_IN | BOARDED
    boarding_pass_code    VARCHAR(40),
    sequence_number       INT,
    gate                  VARCHAR(10),
    boarding_time         DATETIME(6),
    checked_baggage_count INT          NOT NULL DEFAULT 0,
    checkin_channel       VARCHAR(20),                                    -- ONLINE | COUNTER
    checked_in_by         VARCHAR(100),
    checked_in_at         DATETIME(6),
    boarded_at            DATETIME(6),
    created_at            DATETIME(6)  NOT NULL,
    updated_at            DATETIME(6)  NOT NULL,
    UNIQUE KEY uq_checkin_booking_idnum (booking_code, id_number),
    INDEX idx_checkins_flight_date (flight_number, flight_date),
    INDEX idx_checkins_booking (booking_code)
);
