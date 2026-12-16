package com.example.flightservice.provider;

import java.time.LocalDate;
import java.util.List;

/**
 * Nguồn dữ liệu lịch bay. Có hai cài đặt: RestFlightDataProvider (gọi airline-api) và
 * SampleFlightDataProvider (dữ liệu mẫu cục bộ, dùng làm dự phòng). Đổi nguồn không phải sửa logic nghiệp vụ.
 */
public interface FlightDataProvider {
    /** Tên nguồn ghi vào cột flights.source. */
    String sourceName();

    /** Lấy chuyến bay của mọi tuyến từ ngày dateFrom đến ngày dateTo (gồm cả hai đầu). */
    List<FlightData> fetch(LocalDate dateFrom, LocalDate dateTo);
}
