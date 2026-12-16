package com.example.airlineapi.model;

import com.example.airlineapi.exception.BadRequestException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.stream.Collectors;

/**
 * Tiến trình khai thác thực tế của một chuyến bay tại hãng.
 */
public enum OperationPhase {
    SCHEDULED("Đã lên lịch"),
    REFUELING("Đang nạp nhiên liệu"),
    BOARDING("Đang lên máy bay"),
    PREPARING_TAKEOFF("Đang chuẩn bị cất cánh"),
    DEPARTING("Đang khởi hành"),
    IN_FLIGHT("Đang bay"),
    LANDED("Đã hạ cánh"),
    CANCELLED("Đã hủy chuyến");

    private final String label;

    OperationPhase(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    public static OperationPhase parse(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Thiếu tiến trình khai thác (operationPhase)");
        }
        try {
            return OperationPhase.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            String allowed = Arrays.stream(values()).map(Enum::name).collect(Collectors.joining(", "));
            throw new BadRequestException("Tiến trình khai thác không hợp lệ. Giá trị hợp lệ: " + allowed);
        }
    }

    public static String labelOf(String code) {
        if (code == null || code.isBlank()) {
            return SCHEDULED.label;
        }
        try {
            return OperationPhase.valueOf(code.trim().toUpperCase()).label;
        } catch (IllegalArgumentException e) {
            return code;
        }
    }

    /**
     * Ước lượng tiến trình khai thác theo đồng hồ hiện tại nếu điều hành chưa ghi đè thủ công.
     */
    public static OperationPhase estimate(String status, LocalDateTime departureTime,
                                          LocalDateTime arrivalTime, LocalDateTime now) {
        if ("CANCELLED".equalsIgnoreCase(status)) {
            return CANCELLED;
        }
        if (departureTime == null || arrivalTime == null) {
            return SCHEDULED;
        }
        if (!now.isBefore(arrivalTime)) {
            return LANDED;
        }
        if (!now.isBefore(departureTime)) {
            long minsAfterDep = Duration.between(departureTime, now).toMinutes();
            return minsAfterDep < 10 ? DEPARTING : IN_FLIGHT;
        }
        long minsToDep = Duration.between(now, departureTime).toMinutes();
        if (minsToDep <= 10) {
            return DEPARTING;
        }
        if (minsToDep <= 25) {
            return PREPARING_TAKEOFF;
        }
        if (minsToDep <= 50) {
            return BOARDING;
        }
        if (minsToDep <= 90) {
            return REFUELING;
        }
        return SCHEDULED;
    }
}
