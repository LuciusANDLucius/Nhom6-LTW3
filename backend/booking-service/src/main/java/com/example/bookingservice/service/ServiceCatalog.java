package com.example.bookingservice.service;

import com.example.bookingservice.dto.BookingRequest;
import com.example.bookingservice.dto.BookingRequest.PassengerRequest;
import com.example.bookingservice.exception.BadRequestException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Bảng giá dịch vụ thêm của sàn (theo mức nội địa của Vietjet) và quyền lợi đi kèm hạng vé.
 * Giá phải khớp với giá hiển thị ở StepServices.jsx và SeatMapDrawer.jsx.
 */
final class ServiceCatalog {
    private static final Map<String, Long> BAGGAGE = Map.of("none", 0L, "20kg", 200_000L, "30kg", 300_000L, "40kg", 400_000L);
    private static final Map<String, Long> EXTRAS = Map.of("meal-pho", 115_000L, "meal-chicken", 125_000L, "priority", 140_000L);
    private static final long INSURANCE = 44_000L;
    // Deluxe / SkyBoss / Business đã gồm hành lý ký gửi và chọn ghế; SkyBoss, Business đã gồm một suất ăn
    private static final Map<String, String> INCLUDED_BAGGAGE = Map.of("deluxe", "20kg", "premium", "30kg", "business", "40kg");
    private static final List<String> MEAL_INCLUDED = List.of("premium", "business");

    record Charge(long baggage, long extras, long insurance, long seat) {
        static final Charge NONE = new Charge(0, 0, 0, 0);

        long total() {
            return baggage + extras + insurance + seat;
        }
    }

    private ServiceCatalog() {
    }

    static Charge price(BookingRequest request, PassengerRequest passenger, String seatNumber) {
        String fareClass = request.getFareClass().toLowerCase();

        long baggage = 0;
        String baggageId = baggageId(request, passenger);
        if (baggageId != null) {
            long included = BAGGAGE.get(INCLUDED_BAGGAGE.getOrDefault(fareClass, "none"));
            baggage = Math.max(0, lookup(BAGGAGE, baggageId, "Gói hành lý") - included);
        }

        long extras = 0;
        boolean freeMeal = MEAL_INCLUDED.contains(fareClass);
        for (String extra : extraIds(request, passenger)) {
            long price = lookup(EXTRAS, extra, "Dịch vụ");
            if (freeMeal && extra.startsWith("meal-")) {
                freeMeal = false;
                continue;
            }
            extras += price;
        }

        long insurance = insured(request, passenger) ? INSURANCE : 0;
        long seat = seatNumber == null || !"eco".equals(fareClass) ? 0 : seatFee(seatNumber);
        return new Charge(baggage, extras, insurance, seat);
    }

    static String describe(BookingRequest request, PassengerRequest passenger) {
        List<String> parts = new ArrayList<>();
        String baggage = baggageId(request, passenger);
        if (baggage != null && !"none".equals(baggage)) {
            parts.add("baggage=" + baggage);
        }
        List<String> extras = extraIds(request, passenger);
        if (!extras.isEmpty()) {
            parts.add("extras=" + String.join(",", extras));
        }
        if (insured(request, passenger)) {
            parts.add("insurance");
        }
        return parts.isEmpty() ? null : String.join("; ", parts);
    }

    private static String baggageId(BookingRequest request, PassengerRequest passenger) {
        String id = passenger != null && passenger.getBaggageId() != null ? passenger.getBaggageId() : request.getBaggageId();
        return id == null || id.isBlank() ? null : id;
    }

    // Trùng mã thì chỉ tính một lần
    private static List<String> extraIds(BookingRequest request, PassengerRequest passenger) {
        List<String> ids = passenger != null && passenger.getExtraIds() != null ? passenger.getExtraIds() : request.getExtraIds();
        return ids == null ? List.of() : ids.stream().distinct().toList();
    }

    private static boolean insured(BookingRequest request, PassengerRequest passenger) {
        return passenger != null && passenger.getTravelSafe() != null ? passenger.getTravelSafe() : request.isTravelSafe();
    }

    private static long lookup(Map<String, Long> prices, String id, String label) {
        Long price = id == null ? null : prices.get(id);
        if (price == null) {
            throw new BadRequestException(label + " không hợp lệ: " + id);
        }
        return price;
    }

    // Ghế phổ thông: hàng 3-4 phía trước, hàng 5 rộng chân, còn lại tiêu chuẩn
    private static long seatFee(String seatNumber) {
        int row = Integer.parseInt(seatNumber.replaceAll("\\D", ""));
        if (row == 5) return 90_000L;
        return row <= 4 ? 40_000L : 30_000L;
    }
}
