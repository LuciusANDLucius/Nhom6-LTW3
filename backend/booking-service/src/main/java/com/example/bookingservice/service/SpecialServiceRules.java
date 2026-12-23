package com.example.bookingservice.service;

import com.example.bookingservice.client.FlightInfo;
import com.example.bookingservice.dto.BookingRequest.PassengerRequest;
import com.example.bookingservice.exception.BadRequestException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

/**
 * Kiểm tra đầy đủ 11 quy tắc vận chuyển đặc biệt & trẻ em/sơ sinh/thú cưng của Vi Vu Air:
 * 1. WCHR / WCHS / WCHC (xe lăn)
 * 2. BLND (khiếm thị)
 * 3. DEAF (khiếm thính)
 * 4. EXST (mua thêm ghế)
 * 5. PREG (phụ nữ có thai: <=27w thỏa thuận, 27-32w giấy khám <=7 ngày, >32w từ chối)
 * 6. MEDA (xác nhận sức khỏe trước chuyến bay)
 * 7. INF (14 ngày - <2t, ngồi lòng người lớn, không ngồi hàng thoát hiểm), CHD (2 - <12t), UMNR (6 - <12t), YPTA (12 - <14t)
 * 8. Không nhận nôi/cáng/bình oxy
 * 9. Người cao tuổi (>=60t) ưu tiên phục vụ
 * 10. SKY PET (PETC - chó/mèo trong lồng dưới gầm ghế hoặc mua thêm ghế cạnh, tối đa 1 lồng/khách & 2 lồng/chuyến)
 * 11. SKY MATE (SKYM - hỗ trợ suốt hành trình, đặt trước 24h)
 */
public final class SpecialServiceRules {
    public static final Set<String> VALID_PASSENGER_TYPES = Set.of("ADULT", "CHILD", "INFANT");
    public static final Set<String> VALID_SSR_CODES = Set.of(
            "NONE", "WCHR", "WCHS", "WCHC", "BLND", "DEAF",
            "EXST", "PREG", "MEDA", "UMNR", "YPTA", "PETC", "SKYM"
    );

    // Các dịch vụ làm người lớn KHÔNG đủ điều kiện làm người giám hộ/đi cùng cho INF, CHD, WCH, BLND, MEDA
    private static final Set<String> DISQUALIFYING_COMPANION_SSR = Set.of(
            "WCHR", "WCHS", "WCHC", "BLND", "DEAF", "MEDA"
    );

    // Các dịch vụ bắt buộc đặt trước ít nhất 24 tiếng so với giờ khởi hành
    private static final Set<String> REQUIRE_24H_SSR = Set.of(
            "WCHR", "WCHS", "WCHC", "UMNR", "YPTA", "PETC", "SKYM"
    );

    public static final int MAX_INFANTS_PER_FLIGHT = 6;
    public static final int MAX_WHEELCHAIR_ASSIST_PER_FLIGHT = 4;
    public static final int MAX_PETS_PER_FLIGHT = 2;
    public static final int EXIT_ROW_NUMBER = 5; // Hàng 5 trên sơ đồ A320/A321 là hàng thoát hiểm

    private SpecialServiceRules() {}

    public static String normalizeType(String raw) {
        if (raw == null || raw.isBlank()) return "ADULT";
        String norm = raw.trim().toUpperCase();
        if (!VALID_PASSENGER_TYPES.contains(norm)) {
            throw new BadRequestException("Loại hành khách không hợp lệ (ADULT, CHILD hoặc INFANT): " + raw);
        }
        return norm;
    }

    public static String normalizeSsr(String raw) {
        if (raw == null || raw.isBlank()) return "NONE";
        String norm = raw.trim().toUpperCase();
        if (!VALID_SSR_CODES.contains(norm)) {
            throw new BadRequestException("Mã dịch vụ đặc biệt (SSR) không hợp lệ: " + raw);
        }
        return norm;
    }

    public static boolean needsOwnSeat(PassengerRequest p) {
        String type = normalizeType(p.getType());
        if (!"INFANT".equals(type)) return true;
        String ssr = normalizeSsr(p.getSpecialServiceCode());
        int exst = p.getExtraSeatCount() != null ? p.getExtraSeatCount() : 0;
        return "EXST".equals(ssr) || exst > 0;
    }

    public static boolean isRestrictedFromExitRow(PassengerRequest p) {
        String type = normalizeType(p.getType());
        String ssr = normalizeSsr(p.getSpecialServiceCode());
        int pets = p.getPetCount() != null ? p.getPetCount() : 0;
        return !"ADULT".equals(type) || !"NONE".equals(ssr) || pets > 0;
    }

    public static boolean isExitRowSeat(String seatNumber) {
        if (seatNumber == null || seatNumber.isBlank()) return false;
        String digits = seatNumber.replaceAll("[^0-9]", "");
        if (digits.isEmpty()) return false;
        return Integer.parseInt(digits) == EXIT_ROW_NUMBER;
    }

    public static void validateGroup(FlightInfo flight,
                                     List<PassengerRequest> passengers,
                                     long existingInfantsOnFlight,
                                     long existingWheelchairsOnFlight,
                                     long existingPetsOnFlight) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime depTime = flight != null && flight.getDepartureTime() != null
                ? flight.getDepartureTime()
                : now.plusDays(2);
        LocalDate depDate = depTime.toLocalDate();
        long hoursToDep = Duration.between(now, depTime).toHours();

        int eligibleCompanionAdults = 0; // Người lớn >= 18 tuổi, không mang SSR đặc biệt cần hỗ trợ
        int infantCount = 0;
        int childUnder6Count = 0;
        int child6To12WithoutUmnr = 0;
        int youth12To14Count = 0;
        int wchsWchcCount = 0;
        int medaCompanionNeeded = 0;
        int blndCount = 0;
        int petCount = 0;
        int wheelChairFlightNeed = 0;

        for (int i = 0; i < passengers.size(); i++) {
            PassengerRequest p = passengers.get(i);
            String label = "Hành khách " + (i + 1)
                    + (p.getFullName() != null && !p.getFullName().isBlank() ? " (" + p.getFullName().trim() + ")" : "");
            String type = normalizeType(p.getType());
            String ssr = normalizeSsr(p.getSpecialServiceCode());
            LocalDate dob = p.getDateOfBirth();

            // Kiểm tra tuổi nếu có ngày sinh
            Integer ageYears = null;
            Long ageDays = null;
            if (dob != null) {
                if (dob.isAfter(depDate)) {
                    throw new BadRequestException(label + ": Ngày sinh không thể sau ngày khởi hành!");
                }
                ageYears = Period.between(dob, depDate).getYears();
                ageDays = ChronoUnit.DAYS.between(dob, depDate);
            }

            if ("INFANT".equals(type)) {
                infantCount++;
                if (ageDays != null && ageDays < 14) {
                    throw new BadRequestException(label + ": Vi Vu Air từ chối vận chuyển trẻ sơ sinh dưới 14 ngày tuổi!");
                }
                if (ageYears != null && ageYears >= 2) {
                    throw new BadRequestException(label + ": Hành khách từ 2 tuổi trở lên phải đặt vé Trẻ em (CHD) hoặc Người lớn!");
                }
                if ("MEDA".equals(ssr) && !Boolean.TRUE.equals(p.getMedicalCertConfirmed())) {
                    throw new BadRequestException(label + ": Trẻ sơ sinh sức khỏe đặc biệt / sinh non cần xác nhận giấy sức khỏe trước chuyến bay!");
                }
            } else if ("CHILD".equals(type)) {
                if (ageYears != null && (ageYears < 2 || ageYears >= 12)) {
                    throw new BadRequestException(label + ": Vé Trẻ em (CHD) chỉ áp dụng cho hành khách từ 2 đến dưới 12 tuổi!");
                }
                if (ageYears == null || ageYears < 6) {
                    childUnder6Count++;
                } else if (!"UMNR".equals(ssr)) {
                    child6To12WithoutUmnr++;
                }
            } else {
                if (ageYears != null && ageYears < 12) {
                    throw new BadRequestException(label + ": Hành khách dưới 12 tuổi phải chọn loại Trẻ em (CHILD) hoặc Trẻ sơ sinh (INFANT)!");
                }
                if (ageYears != null && ageYears < 14 && !"YPTA".equals(ssr)) {
                    youth12To14Count++;
                }
                boolean isAdult18Plus = (ageYears == null || ageYears >= 18);
                if (isAdult18Plus && !DISQUALIFYING_COMPANION_SSR.contains(ssr)) {
                    eligibleCompanionAdults++;
                }
            }

            // Kiểm tra từng mã dịch vụ đặc biệt (11 rule)
            if (REQUIRE_24H_SSR.contains(ssr) && hoursToDep < 24) {
                throw new BadRequestException(label + ": Dịch vụ " + ssr
                        + " bắt buộc đặt trước ít nhất 24 tiếng so với giờ khởi hành! Vui lòng chọn chuyến bay cách ít nhất 24 giờ hoặc liên hệ tổng đài 1900 1886.");
            }

            switch (ssr) {
                case "WCHR" -> wheelChairFlightNeed++;
                case "WCHS" -> {
                    wchsWchcCount++;
                    wheelChairFlightNeed++;
                }
                case "WCHC" -> {
                    if (Boolean.FALSE.equals(p.getNoCabinLiftAccepted())) {
                        throw new BadRequestException(label + ": Khách WCHC cần xác nhận chấp nhận việc không có thiết bị nâng hỗ trợ trên khoang tàu bay.");
                    }
                    wchsWchcCount++;
                    wheelChairFlightNeed++;
                }
                case "BLND" -> blndCount++;
                case "DEAF" -> {
                    // Nếu đi một mình, kiểm tra 24h & tự phục vụ ở phía dưới sau khi đếm xong người lớn đi cùng
                }
                case "PREG" -> {
                    if ("INFANT".equals(type) || "CHILD".equals(type)) {
                        throw new BadRequestException(label + ": Dịch vụ phụ nữ mang thai (PREG) chỉ áp dụng cho hành khách người lớn!");
                    }
                    Integer weeks = p.getPregnantWeeks();
                    if (weeks == null || weeks < 1 || weeks > 42) {
                        throw new BadRequestException(label + ": Vui lòng nhập số tuần thai hợp lệ (1–42 tuần) cho hành khách PREG!");
                    }
                    if (weeks > 32) {
                        throw new BadRequestException(label + ": Theo quy định an toàn bay, Vi Vu Air từ chối vận chuyển phụ nữ mang thai trên 32 tuần (" + weeks + " tuần)!");
                    }
                    if (weeks > 27 && !Boolean.TRUE.equals(p.getPregnantCertConfirmed())) {
                        throw new BadRequestException(label + ": Thai kỳ từ 27 đến 32 tuần bắt buộc xác nhận có giấy khám thai của bác sĩ chuyên khoa trong vòng 7 ngày gần nhất!");
                    }
                }
                case "MEDA" -> {
                    if (!Boolean.TRUE.equals(p.getMedicalCertConfirmed())) {
                        throw new BadRequestException(label + ": Khách cần xác nhận sức khỏe (MEDA) phải có giấy xác nhận sức khỏe hợp lệ không quá 7 ngày và ký giấy thỏa thuận trách nhiệm!");
                    }
                    if (!Boolean.TRUE.equals(p.getSelfReliantConfirmed())) {
                        medaCompanionNeeded++;
                    }
                }
                case "UMNR" -> {
                    if (!"CHILD".equals(type)) {
                        throw new BadRequestException(label + ": Dịch vụ trẻ em đi một mình (UM) chỉ áp dụng cho Trẻ em 6 đến dưới 12 tuổi!");
                    }
                    if (ageYears != null && (ageYears < 6 || ageYears >= 12)) {
                        throw new BadRequestException(label + ": Trẻ em đi một mình (UM) phải từ 06 đến dưới 12 tuổi!");
                    }
                    if (!Boolean.TRUE.equals(p.getGuardianFormConfirmed())) {
                        throw new BadRequestException(label + ": Trẻ đi một mình (UM) cần xác nhận có người đưa đón 2 đầu và đã điền Giấy đăng ký + Thỏa thuận trách nhiệm!");
                    }
                }
                case "YPTA" -> {
                    if (ageYears != null && (ageYears < 12 || ageYears >= 14)) {
                        throw new BadRequestException(label + ": Trẻ vị thành niên đi một mình (YPTA) áp dụng cho độ tuổi từ 12 đến dưới 14 tuổi!");
                    }
                    if (!Boolean.TRUE.equals(p.getGuardianFormConfirmed())) {
                        throw new BadRequestException(label + ": Khách YPTA cần xác nhận có người đưa đón tại sân bay đi & đến và hoàn tất giấy thỏa thuận trách nhiệm!");
                    }
                }
                default -> {}
            }

            int pPets = p.getPetCount() != null ? p.getPetCount() : 0;
            if ("PETC".equals(ssr) && pPets == 0) {
                pPets = 1;
            }
            if (pPets > 1) {
                throw new BadRequestException(label + ": Mỗi hành khách chỉ được mang tối đa 01 lồng thú cưng (SKY PET)!");
            }
            if (pPets > 0 && hoursToDep < 24) {
                throw new BadRequestException(label + ": Dịch vụ vận chuyển thú cưng (SKY PET) phải đặt trước ít nhất 24 tiếng so với giờ khởi hành!");
            }
            petCount += pPets;
        }

        // Kiểm tra ràng buộc người lớn >= 18 tuổi không mang SSR đi cùng
        if (infantCount > 0) {
            if (eligibleCompanionAdults < 1) {
                throw new BadRequestException("Trẻ sơ sinh (INF) bắt buộc phải có người lớn từ 18 tuổi trở lên (không thuộc diện cần trợ giúp đặc biệt) đi cùng!");
            }
            if (infantCount > eligibleCompanionAdults) {
                throw new BadRequestException("Quy định an toàn: Mỗi người lớn đủ điều kiện chỉ được đi cùng tối đa 01 trẻ sơ sinh (INF)!");
            }
        }

        // Tỷ lệ trẻ em dưới 6 tuổi và INF trên mỗi người lớn đi cùng
        if (childUnder6Count > 0) {
            if (eligibleCompanionAdults < 1) {
                throw new BadRequestException("Trẻ em dưới 6 tuổi không được đi một mình — bắt buộc có người lớn từ 18 tuổi trở lên đủ điều kiện đi cùng!");
            }
            // Mỗi người lớn: tối đa (1 INF + 1 CHD<6t) hoặc (2 CHD<6t) => max 2 suất, trong đó INF chiếm 1 suất
            int maxUnder6Allowed = eligibleCompanionAdults * 2 - infantCount;
            if (childUnder6Count > maxUnder6Allowed) {
                throw new BadRequestException("Mỗi người lớn chỉ được đi cùng tối đa 1 trẻ sơ sinh + 1 trẻ em dưới 6 tuổi, hoặc tối đa 2 trẻ em dưới 6 tuổi!");
            }
        }

        if (child6To12WithoutUmnr > 0 && eligibleCompanionAdults < 1) {
            throw new BadRequestException("Trẻ em 6–<12 tuổi đi không có người lớn >= 18 tuổi đi cùng phải chọn dịch vụ Trẻ em đi một mình (UMNR) và đặt trước 24h!");
        }
        if (youth12To14Count > 0 && eligibleCompanionAdults < 1) {
            throw new BadRequestException("Hành khách từ 12 đến dưới 14 tuổi đi không có người lớn >= 18 tuổi đi cùng phải chọn dịch vụ YPTA và đặt trước 24h!");
        }

        // WCHS / WCHC / MEDA không tự phục vụ: 1 người lớn đủ chuẩn chỉ đi cùng 01 khách
        int strict1To1Need = wchsWchcCount + medaCompanionNeeded;
        if (strict1To1Need > eligibleCompanionAdults) {
            throw new BadRequestException("Khách cần xe lăn lên xuống/trên tàu bay (WCHS/WCHC) hoặc khách MEDA không tự phục vụ bắt buộc phải có người lớn >= 18 tuổi khỏe mạnh đi cùng theo tỷ lệ 1:1!");
        }

        // BLND: nếu đi cùng người lớn -> tối đa 2 BLND / 1 người lớn; nếu không có người lớn -> phải đặt trước 24h & tự phục vụ
        if (blndCount > 0) {
            if (eligibleCompanionAdults > 0) {
                if (blndCount > eligibleCompanionAdults * 2) {
                    throw new BadRequestException("Mỗi hành khách >= 18 tuổi đủ sức khỏe chỉ được đi kèm tối đa 02 hành khách khiếm thị (BLND)!");
                }
            } else {
                if (hoursToDep < 24) {
                    throw new BadRequestException("Khách khiếm thị (BLND) đi một mình bắt buộc đặt trước ít nhất 24 tiếng so với giờ khởi hành!");
                }
                for (PassengerRequest p : passengers) {
                    if ("BLND".equals(normalizeSsr(p.getSpecialServiceCode())) && !Boolean.TRUE.equals(p.getSelfReliantConfirmed())) {
                        throw new BadRequestException("Khách khiếm thị đi một mình phải xác nhận có khả năng tự phục vụ và có người đón tại sân bay đi & đến!");
                    }
                }
            }
        }

        // DEAF không có người đi cùng -> bắt buộc đặt trước 24h & tự phục vụ
        if (eligibleCompanionAdults == 0) {
            for (PassengerRequest p : passengers) {
                if ("DEAF".equals(normalizeSsr(p.getSpecialServiceCode()))) {
                    if (hoursToDep < 24) {
                        throw new BadRequestException("Khách khiếm thính (DEAF) đi một mình bắt buộc đặt trước ít nhất 24 tiếng so với giờ khởi hành!");
                    }
                    if (!Boolean.TRUE.equals(p.getSelfReliantConfirmed())) {
                        throw new BadRequestException("Khách khiếm thính đi một mình cần xác nhận có khả năng tự ăn uống và tự phục vụ suốt chuyến bay!");
                    }
                }
            }
        }

        // Kiểm tra giới hạn sức chứa chuyến bay (INF <= 6, WCH <= 4, PETC <= 2)
        if (infantCount > 0 && existingInfantsOnFlight + infantCount > MAX_INFANTS_PER_FLIGHT) {
            throw new BadRequestException("Chuyến bay đã đạt giới hạn tối đa " + MAX_INFANTS_PER_FLIGHT
                    + " trẻ sơ sinh (INF) trên khoang (hiện còn nhận tối đa " + Math.max(0, MAX_INFANTS_PER_FLIGHT - existingInfantsOnFlight) + " bé)!");
        }
        if (wheelChairFlightNeed > 0 && existingWheelchairsOnFlight + wheelChairFlightNeed > MAX_WHEELCHAIR_ASSIST_PER_FLIGHT) {
            throw new BadRequestException("Chuyến bay đã đạt giới hạn tối đa " + MAX_WHEELCHAIR_ASSIST_PER_FLIGHT
                    + " hành khách hỗ trợ xe lăn trên chuyến!");
        }
        if (petCount > 0 && existingPetsOnFlight + petCount > MAX_PETS_PER_FLIGHT) {
            throw new BadRequestException("Chuyến bay chỉ nhận tối đa " + MAX_PETS_PER_FLIGHT
                    + " lồng thú cưng (SKY PET) trên khoang hành khách!");
        }
    }
}
