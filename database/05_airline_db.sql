-- Database của airline-api (hệ thống của hãng bay). Dữ liệu đội bay & ~400 chuyến mẫu nạp tự động tới 2027-02-11 (FlightSeeder).
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS airline_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE airline_db;

CREATE TABLE IF NOT EXISTS aircraft (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    code           VARCHAR(20)  NOT NULL UNIQUE,             -- VD: VN-A601
    aircraft_type  VARCHAR(40)  NOT NULL,                    -- Airbus A321neo, Boeing 787-9...
    home_base      VARCHAR(3)   NOT NULL,                    -- SGN, HAN...
    business_seats INT          NOT NULL DEFAULT 12,
    economy_seats  INT          NOT NULL DEFAULT 48,
    status         VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',   -- ACTIVE | MAINTENANCE | AOG
    note           VARCHAR(255),
    created_at     DATETIME(6)  NOT NULL,
    updated_at     DATETIME(6)  NOT NULL
);

CREATE TABLE IF NOT EXISTS aircraft_maintenance (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    aircraft_code    VARCHAR(20)  NOT NULL,
    start_time       DATETIME(6)  NOT NULL,
    end_time         DATETIME(6)  NOT NULL,
    maintenance_type VARCHAR(20)  NOT NULL,                  -- A_CHECK | C_CHECK | AOG_REPAIR
    note             VARCHAR(255),
    created_by       VARCHAR(100),
    created_at       DATETIME(6)  NOT NULL,
    INDEX idx_maint_aircraft_time (aircraft_code, start_time, end_time)
);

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
    delay_code              VARCHAR(20),                    -- WEATHER | TECHNICAL | ATC | ROTATIONAL | OPERATIONAL
    aircraft_code           VARCHAR(20),                    -- mã máy bay khai thác (VN-A601..VN-A606)
    aircraft_type           VARCHAR(40),                    -- loại máy bay (Airbus A321neo, Boeing 787-9...)
    leg_sequence            INT,                            -- thứ tự chặng hằng ngày của máy bay (1, 2, 3...)
    gate                    VARCHAR(10),                    -- cổng khởi hành
    delay_minutes           INT           NOT NULL DEFAULT 0,
    operation_phase         VARCHAR(30)   NOT NULL DEFAULT 'SCHEDULED',  -- SCHEDULED | REFUELING | BOARDING | PREPARING_TAKEOFF | DEPARTING | IN_FLIGHT | LANDED | CANCELLED
    operation_note          VARCHAR(255),
    operation_updated_at    DATETIME(6),
    operation_manual        BIT(1)        NOT NULL DEFAULT 0,
    actual_departure_time   DATETIME(6),                    -- ATD thực tế
    actual_arrival_time     DATETIME(6),                    -- ATA thực tế
    publish_status          VARCHAR(20)   NOT NULL DEFAULT 'PUBLISHED',  -- DRAFT | PUBLISHED
    flight_closed           BIT(1)        NOT NULL DEFAULT 0,
    flight_closed_at        DATETIME(6),
    flight_closed_by        VARCHAR(100),
    source                  VARCHAR(20)   NOT NULL,         -- SEED (dữ liệu mẫu) | ADMIN (hãng tạo tay)
    created_at              DATETIME(6)   NOT NULL,
    updated_at              DATETIME(6)   NOT NULL,
    INDEX idx_flights_date (flight_date),
    INDEX idx_flights_number (flight_number),
    INDEX idx_flights_aircraft_date (aircraft_code, flight_date)
);

CREATE TABLE IF NOT EXISTS airline_seats (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    flight_id     VARCHAR(30)  NOT NULL,
    flight_number VARCHAR(10)  NOT NULL,
    flight_date   DATE         NOT NULL,
    seat_number   VARCHAR(10)  NOT NULL,
    seat_class    VARCHAR(20)  NOT NULL,                    -- BUSINESS | ECONOMY
    status        VARCHAR(20)  NOT NULL DEFAULT 'AVAILABLE',-- AVAILABLE | HELD | BOOKED | BLOCKED
    updated_at    DATETIME(6)  NOT NULL,
    UNIQUE KEY uq_airline_seat (flight_id, seat_number),
    INDEX idx_airline_seats_flight (flight_id)
);

CREATE TABLE IF NOT EXISTS airline_users (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    email        VARCHAR(100) NOT NULL UNIQUE,
    password     VARCHAR(100) NOT NULL,                     -- mã hóa BCrypt
    full_name    VARCHAR(100) NOT NULL,
    role         VARCHAR(20)  NOT NULL,                     -- AIRLINE_ADMIN | FLIGHT_OPERATOR | CHECKIN_STAFF
    status       VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',    -- ACTIVE | LOCKED
    station_code VARCHAR(10)  NOT NULL DEFAULT 'ALL',       -- ALL | SGN | HAN | DAD | PQC | CXR | DLI | HPH | VCA
    created_at   DATETIME(6)  NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id        BIGINT AUTO_INCREMENT PRIMARY KEY,
    timestamp DATETIME(6)   NOT NULL,
    actor     VARCHAR(100)  NOT NULL,
    action    VARCHAR(40)   NOT NULL,
    target    VARCHAR(60)   NOT NULL,
    detail    VARCHAR(500)
);

CREATE TABLE IF NOT EXISTS airline_checkins (
    id                        BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_code              VARCHAR(16)  NOT NULL,
    passenger_name            VARCHAR(100) NOT NULL,
    id_number                 VARCHAR(20)  NOT NULL,
    passenger_type            VARCHAR(16)  NOT NULL DEFAULT 'ADULT',         -- ADULT | CHILD | INFANT
    flight_id                 VARCHAR(30),
    flight_number             VARCHAR(10)  NOT NULL,
    flight_date               DATE         NOT NULL,
    departure_airport         VARCHAR(3)   NOT NULL,
    arrival_airport           VARCHAR(3)   NOT NULL,
    departure_time            DATETIME(6)  NOT NULL,
    seat_number               VARCHAR(10)  NULL,            -- NULL nếu khách chưa chọn ghế khi đặt
    fare_class                VARCHAR(20),
    ticket_status             VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',         -- ACTIVE | CANCELLED
    checkin_status            VARCHAR(20)  NOT NULL DEFAULT 'NOT_CHECKED_IN', -- NOT_CHECKED_IN | CHECKED_IN | BOARDED
    boarding_pass_code        VARCHAR(40),
    sequence_number           INT,
    gate                      VARCHAR(10),
    boarding_time             DATETIME(6),
    checked_baggage_count     INT          NOT NULL DEFAULT 0,
    checked_baggage_weight_kg DOUBLE       NOT NULL DEFAULT 0,
    baggage_allowance_kg      INT          NOT NULL DEFAULT 0,
    excess_baggage_fee        BIGINT       NOT NULL DEFAULT 0,
    bag_tag_code              VARCHAR(40),
    special_service_code      VARCHAR(20)  NOT NULL DEFAULT 'NONE',           -- NONE | WCHR | WCHS | WCHC | BLND | DEAF | EXST | PREG | MEDA | UMNR | YPTA | PETC | SKYM
    special_service_note      VARCHAR(255) NULL,
    extra_seat_count          INT          NOT NULL DEFAULT 0,
    pet_count                 INT          NOT NULL DEFAULT 0,
    baggage_offloaded         BIT(1)       NOT NULL DEFAULT 0,
    checkin_channel           VARCHAR(20),                                    -- ONLINE | COUNTER
    checked_in_by             VARCHAR(100),
    checked_in_at             DATETIME(6),
    boarded_at                DATETIME(6),
    created_at                DATETIME(6)  NOT NULL,
    updated_at                DATETIME(6)  NOT NULL,
    UNIQUE KEY uq_checkin_booking_idnum (booking_code, id_number),
    INDEX idx_checkins_flight_date (flight_number, flight_date),
    INDEX idx_checkins_booking (booking_code),
    INDEX idx_checkins_bp (boarding_pass_code)
);
