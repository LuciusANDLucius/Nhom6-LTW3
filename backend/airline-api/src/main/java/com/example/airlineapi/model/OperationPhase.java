package com.example.airlineapi.model;

import com.example.airlineapi.exception.BadRequestException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Tiến trình khai thác thực tế của một chuyến bay tại hãng (State Machine tuần tự).
 * Thứ tự hợp lệ: SCHEDULED -> REFUELING -> BOARDING -> PREPARING_TAKEOFF -> DEPARTING -> IN_FLIGHT -> LANDED.
 */
public enum OperationPhase {
    SCHEDULED("Đã lên lịch", 0),
    REFUELING("Đang nạp nhiên liệu", 1),
    BOARDING("Đang lên máy bay", 2),
    PREPARING_TAKEOFF("Đang chuẩn bị cất cánh", 3),
    DEPARTING("Đang khởi hành", 4),
    IN_FLIGHT("Đang bay", 5),
    LANDED("Đã hạ cánh", 6),
    CANCELLED("Đã hủy chuyến", -1);

    private final String label;
    private final int sequence;

    OperationPhase(String label, int sequence) {
        this.label = label;
        this.sequence = sequence;
    }

    public String label() {
        return label;
    }

    public int sequence() {
        return sequence;
    }

    /** Danh sách tiến trình kế tiếp hợp lệ từ trạng thái hiện tại (giữ nguyên để đổi cổng/ghi chú hoặc tiến 1 bước). */
    public List<OperationPhase> nextAllowedPhases() {
        return switch (this) {
            case SCHEDULED -> List.of(SCHEDULED, REFUELING, BOARDING);
            case REFUELING -> List.of(REFUELING, BOARDING);
            case BOARDING -> List.of(BOARDING, PREPARING_TAKEOFF);
            case PREPARING_TAKEOFF -> List.of(PREPARING_TAKEOFF, DEPARTING);
            case DEPARTING -> List.of(DEPARTING, IN_FLIGHT);
            case IN_FLIGHT -> List.of(IN_FLIGHT, LANDED);
            case LANDED, CANCELLED -> List.of();
        };
    }

    /** Kiểm tra chuyển tiến trình khai thác: không cho nhảy lùi hoặc bỏ cóc các bước trọng yếu. */
    public static void validateTransition(OperationPhase current, OperationPhase next) {
        if (current == CANCELLED) {
            throw new BadRequestException("Chuyến bay đã bị hủy, không thể cập nhật tiến trình khai thác");
        }
        if (current == LANDED) {
            throw new BadRequestException("Chuyến bay đã hạ cánh (LANDED), không thể thay đổi tiến trình khai thác");
        }
        if (next == CANCELLED) {
            throw new BadRequestException("Hãy dùng chức năng Đổi trạng thái để hủy chuyến bay");
        }
        List<OperationPhase> allowed = current.nextAllowedPhases();
        if (!allowed.contains(next)) {
            String allowedText = allowed.stream()
                    .filter(p -> p != current)
                    .map(p -> p.name() + " (" + p.label + ")")
                    .collect(Collectors.joining(", "));
            throw new BadRequestException("Không thể chuyển tiến trình từ " + current.label + " (" + current.name()
                    + ") sang " + next.label + " (" + next.name() + "). Bước kế tiếp hợp lệ: " + allowedText);
        }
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
