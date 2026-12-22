package com.example.bookingservice.service;

import com.example.bookingservice.client.FlightClient;
import com.example.bookingservice.client.FlightInfo;
import com.example.bookingservice.client.PricingPolicyInfo;
import com.example.bookingservice.client.SeatInfo;
import com.example.bookingservice.dto.BookingDTO;
import com.example.bookingservice.dto.BookingRequest;
import com.example.bookingservice.dto.BookingRequest.PassengerRequest;
import com.example.bookingservice.dto.ExchangeOptionsResponse;
import com.example.bookingservice.dto.ExchangeRequest;
import com.example.bookingservice.dto.PaymentRequest;
import com.example.bookingservice.dto.PriceBreakdown;
import com.example.bookingservice.exception.BadRequestException;
import com.example.bookingservice.exception.BookingNotFoundException;
import com.example.bookingservice.exception.ForbiddenException;
import com.example.bookingservice.messaging.BookingEventPublisher;
import com.example.bookingservice.messaging.FlightEventListener;
import com.example.bookingservice.model.Booking;
import com.example.bookingservice.model.Passenger;
import com.example.bookingservice.repository.BookingRepository;
import com.example.bookingservice.repository.PassengerRepository;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class BookingService {
    private static final Logger log = LoggerFactory.getLogger(BookingService.class);
    private static final int HOLD_MINUTES = 10;

    // Hệ số giá theo hạng vé (khớp với bảng giá hiển thị ở frontend)
    private static final Map<String, Double> FARE_MULTIPLIER =
            Map.of("business", 3.1, "premium", 2.2, "deluxe", 1.35, "eco", 1.0);

    private final BookingRepository repository;
    private final PassengerRepository passengerRepository;
    private final FlightClient flightClient;
    private final BookingEventPublisher eventPublisher;
    private final VoucherService voucherService;

    public BookingService(BookingRepository repository,
                          PassengerRepository passengerRepository,
                          FlightClient flightClient,
                          BookingEventPublisher eventPublisher,
                          VoucherService voucherService) {
        this.repository = repository;
        this.passengerRepository = passengerRepository;
        this.flightClient = flightClient;
        this.eventPublisher = eventPublisher;
        this.voucherService = voucherService;
    }

    public List<BookingDTO> getAll(String role) {
        if (!"ADMIN".equals(role)) {
            throw new ForbiddenException("Chỉ quản trị viên mới được xem toàn bộ đơn đặt vé!");
        }
        return repository.findAllByOrderByIdDesc().stream().map(this::toDto).toList();
    }

    public BookingDTO getById(Long id, Long requesterId, String role) {
        Booking booking = repository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Không tìm thấy Booking có id = " + id));
        checkAccess(booking, requesterId, role);
        return toDto(booking);
    }

    public BookingDTO getByCode(String code, Long requesterId, String role) {
        Booking booking = repository.findByBookingCode(code.trim().toUpperCase())
                .orElseThrow(() -> new BookingNotFoundException("Không tìm thấy mã đặt chỗ " + code));
        checkAccess(booking, requesterId, role);
        return toDto(booking);
    }

    public List<BookingDTO> getByUserId(Long userId, Long requesterId, String role) {
        if (!"ADMIN".equals(role) && !userId.equals(requesterId)) {
            throw new ForbiddenException("Bạn chỉ được xem vé của chính mình!");
        }
        return repository.findByUserIdOrderByIdDesc(userId).stream().map(this::toDto).toList();
    }

    /**
     * Bước 1: Tạo đơn đặt vé và GIỮ CHỖ 10 PHÚT (PENDING_PAYMENT) cho đến khi khách thanh toán.
     * Ghế vẫn ở trạng thái HELD trong Redis trong 10 phút, chưa chuyển BOOKED cho tới khi gọi /pay.
     */
    @Transactional
    public BookingDTO create(Long userId, BookingRequest request) {
        validate(request);

        FlightInfo flight;
        List<SeatInfo> seats;
        try {
            flight = flightClient.getFlight(request.getFlightId());
            seats = flightClient.getSeats(request.getFlightId());
        } catch (FeignException.NotFound e) {
            throw new BadRequestException("Chuyến bay không tồn tại!");
        }
        if ("CANCELLED".equals(flight.getStatus())) {
            throw new BadRequestException("Chuyến bay đã bị hủy, không thể đặt vé!");
        }
        if (flight.getDepartureTime() != null && flight.getDepartureTime().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Chuyến bay đã khởi hành, không thể đặt vé!");
        }

        // Kiểm tra ghế (nếu khách chọn trước) hoặc kiểm tra sức chứa khoang (nếu khách chọn lúc Check-in)
        Map<Long, SeatInfo> seatById = seats.stream()
                .collect(Collectors.toMap(SeatInfo::getId, Function.identity()));
        Set<Long> seatIds = new HashSet<>();
        String requiredCabin = requiredCabin(request.getFareClass());
        int unassignedRequested = 0;

        for (PassengerRequest p : request.getPassengers()) {
            if (p.getSeatId() == null) {
                unassignedRequested++;
                continue;
            }
            SeatInfo seat = seatById.get(p.getSeatId());
            if (seat == null) {
                throw new BadRequestException("Ghế id = " + p.getSeatId() + " không thuộc chuyến bay này!");
            }
            if ("BOOKED".equals(seat.getStatus()) || "BLOCKED".equals(seat.getStatus())) {
                throw new BadRequestException("Ghế " + seat.getSeatNumber() + " không còn trống!");
            }
            if (seat.getSeatClass() != null && !requiredCabin.equals(seat.getSeatClass())) {
                throw new BadRequestException("Ghế " + seat.getSeatNumber() + " không thuộc hạng "
                        + ("BUSINESS".equals(requiredCabin) ? "thương gia" : "phổ thông") + " của vé đã chọn!");
            }
            if (!seatIds.add(p.getSeatId())) {
                throw new BadRequestException("Không được chọn trùng ghế " + seat.getSeatNumber() + "!");
            }
        }

        // Chống bán quá chỗ (overbooking) cho trường hợp khách không chọn ghế cụ thể lúc đặt
        if (unassignedRequested > 0) {
            long availableInCabin = seats.stream()
                    .filter(s -> "AVAILABLE".equals(s.getStatus()))
                    .filter(s -> s.getSeatClass() == null || requiredCabin.equals(s.getSeatClass()))
                    .count();
            List<String> cabinFareClasses = "BUSINESS".equals(requiredCabin)
                    ? List.of("business")
                    : List.of("eco", "deluxe", "premium");
            long alreadyUnassigned = passengerRepository.countUnassignedByFlightAndCabin(
                    request.getFlightId(),
                    cabinFareClasses,
                    List.of("PENDING_PAYMENT", "CONFIRMED", "EXCHANGED"));
            long remainingCapacity = availableInCabin - alreadyUnassigned - seatIds.size();
            if (remainingCapacity < unassignedRequested) {
                throw new BadRequestException("Chuyến bay không còn đủ chỗ trống cho hạng "
                        + ("BUSINESS".equals(requiredCabin) ? "thương gia" : "phổ thông") + "!");
            }
        }

        // Giữ ghế 10 phút trong Redis cho những hành khách đã chọn ghế cụ thể
        List<Long> heldSeatIds = new ArrayList<>();
        LocalDateTime earliestExpiry = null;
        try {
            for (PassengerRequest p : request.getPassengers()) {
                if (p.getSeatId() == null) continue;
                SeatInfo holdResult = holdSeat(p.getSeatId(), userId, seatById.get(p.getSeatId()).getSeatNumber());
                heldSeatIds.add(p.getSeatId());
                LocalDateTime exp = holdResult != null && holdResult.getHoldExpiresAt() != null
                        ? holdResult.getHoldExpiresAt()
                        : LocalDateTime.now().plusMinutes(HOLD_MINUTES);
                if (earliestExpiry == null || exp.isBefore(earliestExpiry)) {
                    earliestExpiry = exp;
                }
            }
        } catch (RuntimeException e) {
            releaseHeldSeats(heldSeatIds, userId);
            throw e;
        }
        if (earliestExpiry == null) {
            earliestExpiry = LocalDateTime.now().plusMinutes(HOLD_MINUTES);
        }

        // Lưu đơn PENDING_PAYMENT kèm thời hạn giữ chỗ 10 phút và bảng kê giá + phí + thuế của sàn
        try {
            BreakdownWithVoucher result = calculateBreakdownInternal(flight, request, userId, true);
            PriceBreakdown breakdown = result.breakdown();
            Booking booking = new Booking();
            booking.setBookingCode(generateCode());
            booking.setUserId(userId);
            booking.setFlightId(request.getFlightId());
            booking.setFlightNumber(flight.getFlightNumber());
            booking.setDepartureCode(flight.getDepartureAirportCode());
            booking.setArrivalCode(flight.getArrivalAirportCode());
            booking.setDepartureTime(flight.getDepartureTime());
            booking.setArrivalTime(flight.getArrivalTime());
            booking.setFareClass(request.getFareClass().toLowerCase());
            booking.setBaseTicketPrice(breakdown.baseTicketPrice());
            booking.setServiceFeeAmount(breakdown.serviceFeeAmount());
            booking.setAirportFeeAmount(breakdown.airportFeeAmount());
            booking.setTaxAmount(breakdown.taxAmount());
            booking.setServicesAmount(breakdown.servicesAmount());
            booking.setVoucherCode(breakdown.voucherCode());
            booking.setDiscountAmount(breakdown.discountAmount());
            booking.setContactEmail(request.getContactEmail());
            booking.setContactPhone(request.getContactPhone());
            booking.setTotalPrice(breakdown.totalPrice());
            booking.setStatus("PENDING_PAYMENT");
            booking.setHoldExpiresAt(earliestExpiry);
            booking.setExchangeEligible(false);
            booking = repository.save(booking);

            if (result.appliedVoucher() != null) {
                voucherService.recordUsage(
                        result.appliedVoucher().voucher(),
                        userId,
                        booking.getId(),
                        result.appliedVoucher().discountAmount());
            }

            List<Passenger> passengers = new ArrayList<>();
            for (PassengerRequest p : request.getPassengers()) {
                Passenger passenger = new Passenger();
                passenger.setBookingId(booking.getId());
                passenger.setFullName(p.getFullName().trim());
                passenger.setIdNumber(p.getIdNumber().trim());
                if (p.getSeatId() != null) {
                    passenger.setSeatId(p.getSeatId());
                    passenger.setSeatNumber(seatById.get(p.getSeatId()).getSeatNumber());
                } else {
                    passenger.setSeatId(null);
                    passenger.setSeatNumber(null); // Khách sẽ chọn ghế khi làm thủ tục Check-in
                }
                passengers.add(passengerRepository.save(passenger));
            }

            eventPublisher.publish("BOOKING_PENDING_PAYMENT", userId, booking.getBookingCode(),
                    "Đã giữ chỗ cho đơn " + booking.getBookingCode() + " (chuyến " + booking.getFlightNumber()
                            + " " + booking.getDepartureCode() + " → " + booking.getArrivalCode()
                            + "). Vui lòng thanh toán trước " + formatTime(earliestExpiry) + " (giữ chỗ 10 phút).");
            return BookingDTO.of(booking, passengers);
        } catch (RuntimeException e) {
            releaseHeldSeats(heldSeatIds, userId);
            throw e;
        }
    }

    /**
     * Bước 2: Thanh toán đơn đặt vé trong thời hạn giữ chỗ 10 phút.
     * - Quá 10 phút (hoặc ghế không còn giữ trong Redis): đổi đơn sang EXPIRED, nhả ghế và báo lỗi.
     * - Còn hạn: chốt ghế BOOKED trên flight-service, đổi đơn sang CONFIRMED, đồng bộ vé sang hệ thống Check-in hãng.
     */
    public BookingDTO pay(Long id, Long requesterId, String role, PaymentRequest request) {
        Booking booking = repository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Không tìm thấy Booking có id = " + id));
        checkAccess(booking, requesterId, role);

        if ("CONFIRMED".equals(booking.getStatus())) {
            throw new BadRequestException("Đơn đặt vé " + booking.getBookingCode() + " đã được thanh toán trước đó!");
        }
        if ("EXPIRED".equals(booking.getStatus())) {
            throw new BadRequestException("Đơn đặt vé đã hết hạn giữ chỗ 10 phút, vui lòng đặt lại!");
        }
        if (!"PENDING_PAYMENT".equals(booking.getStatus())) {
            throw new BadRequestException("Không thể thanh toán đơn ở trạng thái " + booking.getStatus());
        }

        List<Passenger> passengers = passengerRepository.findByBookingId(id);
        LocalDateTime now = LocalDateTime.now();

        // Kiểm tra mốc hết hạn giữ chỗ 10 phút trên booking
        if (booking.getHoldExpiresAt() != null && now.isAfter(booking.getHoldExpiresAt())) {
            markExpiredAndRelease(booking, passengers);
            throw new BadRequestException("Đã hết thời gian giữ chỗ 10 phút, ghế đã được nhả. Vui lòng đặt vé lại!");
        }

        // Kiểm tra chuyến bay vẫn còn hiệu lực
        FlightInfo flight = flightClient.getFlight(booking.getFlightId());
        if ("CANCELLED".equals(flight.getStatus())) {
            throw new BadRequestException("Chuyến bay đã bị hủy, không thể thanh toán!");
        }
        if (flight.getDepartureTime() != null && flight.getDepartureTime().isBefore(now)) {
            throw new BadRequestException("Chuyến bay đã khởi hành, không thể thanh toán!");
        }

        // Kiểm tra khóa giữ ghế 10 phút trên Redis (chỉ với hành khách đã chọn ghế trước)
        for (Passenger p : passengers) {
            if (p.getSeatId() == null) continue;
            SeatInfo holdInfo = flightClient.getSeatHold(p.getSeatId(), booking.getUserId());
            if ("BOOKED".equals(holdInfo.getStatus())) {
                markExpiredAndRelease(booking, passengers);
                throw new BadRequestException("Ghế " + p.getSeatNumber() + " đã có người khác đặt!");
            }
            if (!holdInfo.isHeld() || !holdInfo.isHeldByCurrentUser()) {
                markExpiredAndRelease(booking, passengers);
                throw new BadRequestException("Đã hết thời gian giữ chỗ 10 phút cho ghế " + p.getSeatNumber()
                        + ". Vui lòng đặt vé lại!");
            }
        }

        // Chốt ghế BOOKED trên flight-service (chỉ với hành khách đã chọn ghế trước)
        List<Long> bookedSeatIds = new ArrayList<>();
        try {
            for (Passenger p : passengers) {
                if (p.getSeatId() == null) continue;
                flightClient.updateSeatStatus(p.getSeatId(), Map.of("status", "BOOKED"));
                bookedSeatIds.add(p.getSeatId());
            }
        } catch (RuntimeException e) {
            releaseBookedSeats(bookedSeatIds);
            throw e;
        }

        String method = (request != null && request.getPaymentMethod() != null && !request.getPaymentMethod().isBlank())
                ? request.getPaymentMethod().trim().toUpperCase()
                : "CARD";
        booking.setStatus("CONFIRMED");
        booking.setPaidAt(now);
        booking.setPaymentMethod(method);
        booking.setPaymentReference("PAY-" + booking.getBookingCode() + "-" + (System.currentTimeMillis() % 100000));
        repository.save(booking);

        // Thông báo cho khách & đồng bộ vé sang hệ thống Check-in của hãng bay
        eventPublisher.publish("BOOKING_SUCCESS", booking.getUserId(), booking.getBookingCode(),
                "Thanh toán thành công, mã đặt chỗ " + booking.getBookingCode() + " - chuyến "
                        + booking.getFlightNumber() + " " + booking.getDepartureCode() + " → "
                        + booking.getArrivalCode() + " lúc " + formatTime(booking.getDepartureTime())
                        + ". Quý khách có thể làm thủ tục Check-in trên trang hãng bay trước giờ bay 24 giờ.");
        eventPublisher.publishTicketSync("TICKET_ISSUED", booking, passengers);

        return BookingDTO.of(booking, passengers);
    }

    /** Quét định kỳ các đơn PENDING_PAYMENT quá 10 phút giữ chỗ -> tự chuyển EXPIRED và nhả ghế. */
    public int expirePendingBookings() {
        List<Booking> expired = repository.findByStatusAndHoldExpiresAtBefore("PENDING_PAYMENT", LocalDateTime.now());
        for (Booking b : expired) {
            List<Passenger> passengers = passengerRepository.findByBookingId(b.getId());
            markExpiredAndRelease(b, passengers);
        }
        return expired.size();
    }

    private void markExpiredAndRelease(Booking booking, List<Passenger> passengers) {
        booking.setStatus("EXPIRED");
        booking.setCancelReason("Hết thời gian giữ chỗ 10 phút chưa thanh toán");
        repository.save(booking);
        voucherService.releaseForBooking(booking.getId());
        releaseHeldSeats(passengers.stream().map(Passenger::getSeatId).filter(Objects::nonNull).toList(), booking.getUserId());
        eventPublisher.publish("BOOKING_EXPIRED", booking.getUserId(), booking.getBookingCode(),
                "Đơn giữ chỗ " + booking.getBookingCode() + " (chuyến " + booking.getFlightNumber()
                        + ") đã hết thời hạn 10 phút chưa thanh toán và tự động nhả ghế.");
        log.info("Đã tự động hết hạn đơn {} do quá 10 phút giữ chỗ", booking.getBookingCode());
    }

    /**
     * Xem chính sách đổi vé và danh sách chuyến bay thay thế trên CÙNG TUYẾN BAY nhưng VÀO NGÀY KHÁC
     * dành cho các đơn có chuyến bay bị hãng hủy (CANCELLED_BY_AIRLINE).
     */
    public ExchangeOptionsResponse getExchangeOptions(Long id, Long requesterId, String role, LocalDate targetDate) {
        Booking booking = repository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Không tìm thấy Booking có id = " + id));
        checkAccess(booking, requesterId, role);

        List<Passenger> passengers = passengerRepository.findByBookingId(id);
        int passengerCount = Math.max(1, passengers.size());
        String route = booking.getDepartureCode() + " → " + booking.getArrivalCode();

        if (!"CANCELLED_BY_AIRLINE".equals(booking.getStatus()) || !booking.isExchangeEligible()) {
            return new ExchangeOptionsResponse(
                    booking.getId(), booking.getBookingCode(), booking.getStatus(), route,
                    booking.getFlightNumber(), booking.getDepartureTime(), booking.getFareClass(), passengerCount,
                    false, BigDecimal.ZERO, BigDecimal.ZERO, booking.getExchangeDeadline(),
                    "Chỉ áp dụng chính sách đổi vé cho các đơn đã thanh toán có chuyến bay bị hãng hủy.",
                    List.of());
        }

        if (booking.getExchangeDeadline() != null && LocalDateTime.now().isAfter(booking.getExchangeDeadline())) {
            return new ExchangeOptionsResponse(
                    booking.getId(), booking.getBookingCode(), booking.getStatus(), route,
                    booking.getFlightNumber(), booking.getDepartureTime(), booking.getFareClass(), passengerCount,
                    false, BigDecimal.ZERO, BigDecimal.ZERO, booking.getExchangeDeadline(),
                    "Đã quá thời hạn hỗ trợ đổi vé miễn phí.",
                    List.of());
        }

        LocalDate cancelledDate = booking.getDepartureTime() != null
                ? booking.getDepartureTime().toLocalDate()
                : LocalDate.now();
        List<FlightInfo> candidates;
        if (targetDate != null) {
            if (targetDate.equals(cancelledDate)) {
                throw new BadRequestException("Chính sách đổi vé áp dụng cho ngày bay khác với ngày bị hủy (" + cancelledDate + ")!");
            }
            if (targetDate.isBefore(LocalDate.now())) {
                throw new BadRequestException("Ngày đổi vé phải từ hôm nay trở đi!");
            }
            candidates = flightClient.searchFlights(booking.getDepartureCode(), booking.getArrivalCode(), targetDate.toString());
        } else {
            LocalDate from = LocalDate.now();
            LocalDate to = from.plusDays(10);
            candidates = flightClient.searchFlightsRange(
                    booking.getDepartureCode(), booking.getArrivalCode(), from.toString(), to.toString());
        }

        boolean needBusiness = "BUSINESS".equals(requiredCabin(booking.getFareClass()));
        LocalDateTime now = LocalDateTime.now();
        List<FlightInfo> available = candidates.stream()
                .filter(f -> !"CANCELLED".equalsIgnoreCase(f.getStatus()))
                .filter(f -> f.getDepartureTime() != null && f.getDepartureTime().isAfter(now))
                .filter(f -> !f.getDepartureTime().toLocalDate().equals(cancelledDate)) // phải là hôm khác
                .filter(f -> (needBusiness ? f.getAvailableBusinessSeats() : f.getAvailableEconomySeats()) >= passengerCount)
                .toList();

        String policy = booking.getExchangePolicy() != null
                ? booking.getExchangePolicy()
                : FlightEventListener.EXCHANGE_POLICY_TEXT;

        return new ExchangeOptionsResponse(
                booking.getId(), booking.getBookingCode(), booking.getStatus(), route,
                booking.getFlightNumber(), booking.getDepartureTime(), booking.getFareClass(), passengerCount,
                true, BigDecimal.ZERO, BigDecimal.ZERO, booking.getExchangeDeadline(),
                policy, available);
    }

    /**
     * Đổi vé miễn phí cho đơn bị hãng hủy (CANCELLED_BY_AIRLINE) sang một chuyến bay khác
     * trên CÙNG TUYẾN BAY (departureCode -> arrivalCode) nhưng vào NGÀY KHÁC.
     */
    @Transactional
    public BookingDTO exchange(Long id, Long requesterId, String role, ExchangeRequest request) {
        if (request == null || request.getTargetFlightId() == null) {
            throw new BadRequestException("Vui lòng chọn chuyến bay mới (targetFlightId) để đổi vé!");
        }
        Booking booking = repository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Không tìm thấy Booking có id = " + id));
        checkAccess(booking, requesterId, role);

        if (!"CANCELLED_BY_AIRLINE".equals(booking.getStatus()) || !booking.isExchangeEligible()) {
            throw new BadRequestException("Đơn đặt vé này không thuộc diện được đổi vé do hãng hủy chuyến!");
        }
        if (booking.getExchangeDeadline() != null && LocalDateTime.now().isAfter(booking.getExchangeDeadline())) {
            throw new BadRequestException("Đã quá hạn đổi vé miễn phí (" + formatTime(booking.getExchangeDeadline()) + ")!");
        }

        FlightInfo targetFlight;
        List<SeatInfo> targetSeats;
        try {
            targetFlight = flightClient.getFlight(request.getTargetFlightId());
            targetSeats = flightClient.getSeats(request.getTargetFlightId());
        } catch (FeignException.NotFound e) {
            throw new BadRequestException("Chuyến bay mới không tồn tại!");
        }

        if ("CANCELLED".equalsIgnoreCase(targetFlight.getStatus())) {
            throw new BadRequestException("Chuyến bay mới cũng đã bị hủy, vui lòng chọn chuyến khác!");
        }
        if (targetFlight.getDepartureTime() == null || !targetFlight.getDepartureTime().isAfter(LocalDateTime.now())) {
            throw new BadRequestException("Chuyến bay mới đã khởi hành, vui lòng chọn chuyến khác!");
        }

        // Bắt buộc ĐÚNG CÙNG TUYẾN BAY
        if (!booking.getDepartureCode().equalsIgnoreCase(targetFlight.getDepartureAirportCode())
                || !booking.getArrivalCode().equalsIgnoreCase(targetFlight.getArrivalAirportCode())) {
            throw new BadRequestException("Chỉ được đổi sang chuyến bay cùng tuyến "
                    + booking.getDepartureCode() + " → " + booking.getArrivalCode() + "!");
        }

        // Bắt buộc VÀO NGÀY KHÁC với chuyến bị hủy
        LocalDate cancelledDate = booking.getDepartureTime() != null ? booking.getDepartureTime().toLocalDate() : null;
        LocalDate newDate = targetFlight.getDepartureTime().toLocalDate();
        if (cancelledDate != null && newDate.equals(cancelledDate)) {
            throw new BadRequestException("Chính sách đổi vé yêu cầu chọn chuyến vào ngày khác với ngày bị hủy (" + cancelledDate + ")!");
        }

        List<Passenger> passengers = passengerRepository.findByBookingId(id);
        String requiredCabin = requiredCabin(booking.getFareClass());
        List<SeatInfo> chosenSeats = resolveExchangeSeats(targetSeats, request.getSeatIds(), passengers.size(), requiredCabin);

        // Chốt ghế mới trên flight-service
        List<Long> newlyBookedSeatIds = new ArrayList<>();
        try {
            for (SeatInfo seat : chosenSeats) {
                flightClient.updateSeatStatus(seat.getId(), Map.of("status", "BOOKED"));
                newlyBookedSeatIds.add(seat.getId());
            }
        } catch (RuntimeException e) {
            releaseBookedSeats(newlyBookedSeatIds);
            throw e;
        }

        try {
            // Lưu vết chuyến bị hủy cũ và cập nhật sang chuyến ngày mới
            booking.setExchangedFromFlightId(booking.getFlightId());
            booking.setExchangedFromFlightNumber(booking.getFlightNumber());
            booking.setExchangedFromDepartureTime(booking.getDepartureTime());
            booking.setExchangedAt(LocalDateTime.now());

            booking.setFlightId(targetFlight.getId());
            booking.setFlightNumber(targetFlight.getFlightNumber());
            booking.setDepartureTime(targetFlight.getDepartureTime());
            booking.setArrivalTime(targetFlight.getArrivalTime());
            booking.setStatus("EXCHANGED");
            booking.setExchangeEligible(false);
            booking.setRefundAmount(BigDecimal.ZERO);
            booking.setCancelReason(null);
            repository.save(booking);

            for (int i = 0; i < passengers.size(); i++) {
                Passenger p = passengers.get(i);
                SeatInfo newSeat = chosenSeats.get(i);
                p.setSeatId(newSeat.getId());
                p.setSeatNumber(newSeat.getSeatNumber());
                passengerRepository.save(p);
            }

            eventPublisher.publish("BOOKING_EXCHANGED", booking.getUserId(), booking.getBookingCode(),
                    "Đổi vé miễn phí thành công cho mã " + booking.getBookingCode() + ": từ chuyến "
                            + booking.getExchangedFromFlightNumber() + " (" + formatTime(booking.getExchangedFromDepartureTime())
                            + ") sang chuyến " + booking.getFlightNumber() + " (" + formatTime(booking.getDepartureTime())
                            + ", tuyến " + booking.getDepartureCode() + " → " + booking.getArrivalCode()
                            + "). Quý khách vui lòng làm thủ tục Check-in lại trên trang hãng bay trước giờ bay 24 giờ.");
            eventPublisher.publishTicketSync("TICKET_EXCHANGED", booking, passengers);

            return BookingDTO.of(booking, passengers);
        } catch (RuntimeException e) {
            releaseBookedSeats(newlyBookedSeatIds);
            throw e;
        }
    }

    // Hủy vé:
    // - PENDING_PAYMENT (chưa thanh toán) -> CANCELLED (nhả ghế giữ chỗ Redis, không hoàn tiền)
    // - CONFIRMED / EXCHANGED (đã thanh toán) -> REFUND_PENDING (trả ghế + đồng bộ hủy check-in hãng + chờ duyệt hoàn tiền 80%)
    @Transactional
    public BookingDTO cancel(Long id, Long requesterId, String role, String reason) {
        Booking booking = repository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Không tìm thấy Booking có id = " + id));
        checkAccess(booking, requesterId, role);

        boolean isPending = "PENDING_PAYMENT".equals(booking.getStatus());
        boolean isPaid = "CONFIRMED".equals(booking.getStatus()) || "EXCHANGED".equals(booking.getStatus());
        if (!isPending && !isPaid) {
            throw new BadRequestException("Vé này đang ở trạng thái " + booking.getStatus() + ", không thể hủy!");
        }
        if (booking.getDepartureTime() != null && booking.getDepartureTime().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Chuyến bay đã khởi hành, không thể hủy vé!");
        }

        String normalizedReason = (reason != null && !reason.trim().isEmpty())
                ? reason.trim()
                : ("ADMIN".equals(role) ? "Quản trị viên hủy đơn" : "Khách hàng yêu cầu hủy vé");
        booking.setCancelReason(normalizedReason);
        booking.setExchangeEligible(false);

        List<Passenger> passengers = passengerRepository.findByBookingId(id);
        List<Long> seatIds = passengers.stream().map(Passenger::getSeatId).filter(Objects::nonNull).toList();
        if (isPending) {
            booking.setStatus("CANCELLED");
            booking.setRefundAmount(BigDecimal.ZERO);
            repository.save(booking);
            voucherService.releaseForBooking(booking.getId());
            releaseHeldSeats(seatIds, booking.getUserId());
            eventPublisher.publish("BOOKING_CANCELLED", booking.getUserId(), booking.getBookingCode(),
                    "Đơn giữ chỗ " + booking.getBookingCode() + " đã được hủy (" + normalizedReason + ").");
        } else {
            BigDecimal refund = booking.getTotalPrice() != null
                    ? booking.getTotalPrice().multiply(BigDecimal.valueOf(0.80)).setScale(0, java.math.RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            booking.setStatus("REFUND_PENDING");
            booking.setRefundAmount(refund);
            repository.save(booking);
            releaseBookedSeats(seatIds);
            eventPublisher.publishTicketSync("TICKET_CANCELLED", booking, passengers);
            eventPublisher.publish("BOOKING_CANCELLED", booking.getUserId(), booking.getBookingCode(),
                    "Đơn " + booking.getBookingCode() + " đã hủy (" + normalizedReason
                            + ") và chuyển sang chờ duyệt hoàn tiền " + refund + " VND.");
        }

        return BookingDTO.of(booking, passengers);
    }

    // Admin sàn duyệt hoàn tiền cho đơn REFUND_PENDING hoặc CANCELLED_BY_AIRLINE -> chuyển sang REFUNDED
    @Transactional
    public BookingDTO approveRefund(Long id, String role, String refundReference) {
        if (!"ADMIN".equals(role)) {
            throw new ForbiddenException("Chỉ quản trị viên mới được duyệt hoàn tiền!");
        }
        Booking booking = repository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException("Không tìm thấy Booking có id = " + id));
        boolean canRefund = "REFUND_PENDING".equals(booking.getStatus())
                || "CANCELLED_BY_AIRLINE".equals(booking.getStatus());
        if (!canRefund) {
            throw new BadRequestException("Chỉ có thể duyệt hoàn tiền cho đơn ở trạng thái REFUND_PENDING hoặc CANCELLED_BY_AIRLINE!");
        }

        // Chỉ hoàn số tiền đã được ghi nhận lúc hủy. Đơn hãng hủy khi khách chưa thanh toán có refundAmount = 0,
        // không được lấy totalPrice làm số tiền hoàn (tránh hoàn tiền cho đơn chưa từng trả).
        BigDecimal amount = booking.getRefundAmount();
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Đơn " + booking.getBookingCode()
                    + " không có khoản tiền nào cần hoàn (khách chưa thanh toán hoặc số tiền hoàn bằng 0)!");
        }
        String ref = (refundReference != null && !refundReference.trim().isEmpty())
                ? refundReference.trim()
                : "RF-" + booking.getBookingCode() + "-" + (System.currentTimeMillis() % 100000);

        booking.setStatus("REFUNDED");
        booking.setExchangeEligible(false);
        booking.setRefundReference(ref);
        booking.setRefundedAt(LocalDateTime.now());
        repository.save(booking);

        List<Passenger> passengers = passengerRepository.findByBookingId(id);
        eventPublisher.publish("BOOKING_REFUNDED", booking.getUserId(), booking.getBookingCode(),
                "Đã hoàn tiền " + amount + " VND cho đơn " + booking.getBookingCode()
                        + " (mã giao dịch: " + ref + ").");
        return BookingDTO.of(booking, passengers);
    }

    private List<SeatInfo> resolveExchangeSeats(List<SeatInfo> targetSeats, List<Long> requestedSeatIds,
                                                int requiredCount, String requiredCabin) {
        Map<Long, SeatInfo> byId = targetSeats.stream()
                .collect(Collectors.toMap(SeatInfo::getId, Function.identity()));

        if (requestedSeatIds != null && !requestedSeatIds.isEmpty()) {
            if (requestedSeatIds.size() != requiredCount) {
                throw new BadRequestException("Cần chọn đúng " + requiredCount + " ghế cho đơn đổi vé!");
            }
            Set<Long> unique = new HashSet<>();
            List<SeatInfo> chosen = new ArrayList<>();
            for (Long sid : requestedSeatIds) {
                SeatInfo s = byId.get(sid);
                if (s == null) {
                    throw new BadRequestException("Ghế id = " + sid + " không thuộc chuyến bay mới!");
                }
                if (!"AVAILABLE".equals(s.getStatus())) {
                    throw new BadRequestException("Ghế " + s.getSeatNumber() + " trên chuyến mới không còn trống!");
                }
                if (s.getSeatClass() != null && !requiredCabin.equals(s.getSeatClass())) {
                    throw new BadRequestException("Ghế " + s.getSeatNumber() + " không khớp hạng vé " + requiredCabin + "!");
                }
                if (!unique.add(sid)) {
                    throw new BadRequestException("Không được chọn trùng ghế " + s.getSeatNumber() + "!");
                }
                chosen.add(s);
            }
            return chosen;
        }

        // Không truyền seatIds -> tự chọn các ghế AVAILABLE đúng hạng trên chuyến mới
        List<SeatInfo> auto = targetSeats.stream()
                .filter(s -> "AVAILABLE".equals(s.getStatus()))
                .filter(s -> s.getSeatClass() == null || requiredCabin.equals(s.getSeatClass()))
                .limit(requiredCount)
                .toList();
        if (auto.size() < requiredCount) {
            throw new BadRequestException("Chuyến bay mới không còn đủ " + requiredCount
                    + " ghế trống hạng " + requiredCabin + "!");
        }
        return auto;
    }

    private String requiredCabin(String fareClass) {
        return "business".equalsIgnoreCase(fareClass) ? "BUSINESS" : "ECONOMY";
    }

    private BookingDTO toDto(Booking booking) {
        return BookingDTO.of(booking, passengerRepository.findByBookingId(booking.getId()));
    }

    // Chỉ chủ vé hoặc ADMIN được xem, thanh toán, đổi vé và hủy
    private void checkAccess(Booking booking, Long requesterId, String role) {
        if (!"ADMIN".equals(role) && !booking.getUserId().equals(requesterId)) {
            throw new ForbiddenException("Bạn không có quyền với đơn đặt vé này!");
        }
    }

    private SeatInfo holdSeat(Long seatId, Long userId, String seatNumber) {
        try {
            return flightClient.holdSeat(seatId, userId);
        } catch (FeignException.Conflict e) {
            throw new BadRequestException("Ghế " + seatNumber + " đang được người khác giữ, vui lòng chọn ghế khác!");
        } catch (FeignException.BadRequest e) {
            throw new BadRequestException("Ghế " + seatNumber + " đã có người đặt!");
        }
    }

    /** Báo giá chi tiết do SÀN tính: giá vé sàn theo hạng + phí dịch vụ/quản trị + phí sân bay + thuế VAT + dịch vụ thêm. */
    public PriceBreakdown quote(BookingRequest request) {
        if (request == null || request.getFlightId() == null) {
            throw new BadRequestException("Vui lòng chọn chuyến bay!");
        }
        if (request.getFareClass() == null || !FARE_MULTIPLIER.containsKey(request.getFareClass().toLowerCase())) {
            throw new BadRequestException("Hạng vé không hợp lệ!");
        }
        FlightInfo flight;
        try {
            flight = flightClient.getFlight(request.getFlightId());
        } catch (FeignException.NotFound e) {
            throw new BadRequestException("Chuyến bay không tồn tại!");
        }
        return calculateBreakdownInternal(flight, request, null, false).breakdown();
    }

    private record BreakdownWithVoucher(PriceBreakdown breakdown, VoucherService.AppliedVoucher appliedVoucher) {}

    // Tổng tiền do SÀN quyết định = Giá vé sàn theo hạng (đã giảm nếu có voucher) + Phí dịch vụ/quản trị + Phí sân bay + Thuế VAT + Dịch vụ thêm
    private BreakdownWithVoucher calculateBreakdownInternal(FlightInfo flight, BookingRequest request, Long userId, boolean strictVoucher) {
        PricingPolicyInfo policy = fetchPricingPolicy();
        int passengers = (request.getPassengers() == null || request.getPassengers().isEmpty())
                ? 1
                : request.getPassengers().size();
        String fareClass = request.getFareClass().toLowerCase();
        double multiplier = FARE_MULTIPLIER.get(fareClass);

        BigDecimal unitFare = flight.getPrice() != null ? flight.getPrice() : BigDecimal.ZERO;
        long rawBaseTicket = Math.round(unitFare.doubleValue() * multiplier) * passengers;

        VoucherService.AppliedVoucher appliedVoucher = null;
        long discountAmount = 0L;
        String voucherCode = null;
        if (request.getPromoCode() != null && !request.getPromoCode().isBlank()) {
            try {
                appliedVoucher = voucherService.checkAndCalculate(request.getPromoCode(), userId, BigDecimal.valueOf(rawBaseTicket));
                discountAmount = appliedVoucher.discountAmount().longValue();
                voucherCode = appliedVoucher.voucher().getCode();
            } catch (BadRequestException e) {
                if (strictVoucher) {
                    throw e;
                }
            }
        }
        long baseTicket = Math.max(0L, rawBaseTicket - discountAmount);

        long serviceFeePerPax = (policy.getPlatformServiceFee() == null ? 0L : policy.getPlatformServiceFee().longValue())
                + (policy.getAdminFee() == null ? 0L : policy.getAdminFee().longValue());
        long airportFeePerPax = policy.getAirportFee() == null ? 0L : policy.getAirportFee().longValue();

        long totalServiceFee = serviceFeePerPax * passengers;
        long totalAirportFee = airportFeePerPax * passengers;
        BigDecimal vatRate = policy.getVatRate() != null ? policy.getVatRate() : BigDecimal.valueOf(10.0);
        long tax = Math.round((baseTicket + totalServiceFee) * (vatRate.doubleValue() / 100.0));
        long services = request.getServicesAmount() == null ? 0L : Math.max(0L, request.getServicesAmount());
        long grandTotal = baseTicket + totalServiceFee + totalAirportFee + tax + services;

        PriceBreakdown breakdown = new PriceBreakdown(
                unitFare,
                fareClass,
                passengers,
                BigDecimal.valueOf(baseTicket),
                voucherCode,
                BigDecimal.valueOf(discountAmount),
                BigDecimal.valueOf(totalServiceFee),
                BigDecimal.valueOf(totalAirportFee),
                vatRate,
                BigDecimal.valueOf(tax),
                BigDecimal.valueOf(services),
                BigDecimal.valueOf(grandTotal));
        return new BreakdownWithVoucher(breakdown, appliedVoucher);
    }

    private PricingPolicyInfo fetchPricingPolicy() {
        try {
            PricingPolicyInfo policy = flightClient.getPricingPolicy();
            return policy != null ? policy : PricingPolicyInfo.defaults();
        } catch (RuntimeException e) {
            log.warn("Không lấy được biểu phí/thuế từ flight-service ({}), dùng biểu mặc định", e.getClass().getSimpleName());
            return PricingPolicyInfo.defaults();
        }
    }

    private void validate(BookingRequest request) {
        if (request.getFlightId() == null) {
            throw new BadRequestException("Vui lòng chọn chuyến bay!");
        }
        if (request.getFareClass() == null || !FARE_MULTIPLIER.containsKey(request.getFareClass().toLowerCase())) {
            throw new BadRequestException("Hạng vé không hợp lệ!");
        }
        if (request.getPassengers() == null || request.getPassengers().isEmpty()) {
            throw new BadRequestException("Cần ít nhất 1 hành khách!");
        }
        for (PassengerRequest p : request.getPassengers()) {
            if (p.getFullName() == null || p.getFullName().isBlank()
                    || p.getIdNumber() == null || p.getIdNumber().isBlank()) {
                throw new BadRequestException("Mỗi hành khách cần họ tên và CCCD/passport!");
            }
        }
    }

    private void releaseHeldSeats(List<Long> seatIds, Long userId) {
        for (Long seatId : seatIds) {
            try {
                flightClient.releaseSeat(seatId, userId);
            } catch (RuntimeException ignored) {
            }
        }
    }

    private void releaseBookedSeats(List<Long> seatIds) {
        for (Long seatId : seatIds) {
            try {
                flightClient.updateSeatStatus(seatId, Map.of("status", "AVAILABLE"));
            } catch (RuntimeException ignored) {
            }
        }
    }

    private String formatTime(LocalDateTime time) {
        return time == null ? "" : time.format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy"));
    }

    private String generateCode() {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        Random random = new Random();
        StringBuilder sb = new StringBuilder("BK");
        for (int i = 0; i < 6; i++) {
            sb.append(chars.charAt(random.nextInt(chars.length())));
        }
        return sb.toString();
    }
}
