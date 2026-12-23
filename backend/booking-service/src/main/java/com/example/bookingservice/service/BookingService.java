package com.example.bookingservice.service;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import com.example.bookingservice.client.AirlineSeatGateway;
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
import com.example.bookingservice.exception.SeatRejectedException;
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
import java.time.Period;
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
    // Ngừng bán, thanh toán, đổi và hủy vé 60 phút trước giờ bay
    private static final long SALES_CUTOFF_MINUTES = 60;
    private final Map<Long, ReentrantLock> flightLocks = new ConcurrentHashMap<>();
    private static final Logger log = LoggerFactory.getLogger(BookingService.class);
    private static final int HOLD_MINUTES = 10;
    private static final int MAX_PASSENGERS = 9;
    private static final double CHILD_FARE_RATE = 0.85;
    private static final long PET_FEE_VND = 500_000L;
    private static final long SKY_MATE_FEE_VND = 250_000L;
    private static final List<String> ACTIVE_STATUSES = List.of("PENDING_PAYMENT", "CONFIRMED", "EXCHANGED");
    private static final List<String> WCH_CODES = List.of("WCHR", "WCHS", "WCHC");

    // Hệ số giá theo hạng vé (khớp với bảng giá hiển thị ở frontend)
    private static final Map<String, Double> FARE_MULTIPLIER =
            Map.of("business", 3.1, "premium", 2.2, "deluxe", 1.35, "eco", 1.0);

    private final BookingRepository repository;
    private final PassengerRepository passengerRepository;
    private final FlightClient flightClient;
    private final BookingEventPublisher eventPublisher;
    private final VoucherService voucherService;
    private final AirlineSeatGateway airlineSeats;
    private final BookingLocks bookingLocks;

    public BookingService(BookingRepository repository,
                          PassengerRepository passengerRepository,
                          FlightClient flightClient,
                          BookingEventPublisher eventPublisher,
                          VoucherService voucherService,
                          AirlineSeatGateway airlineSeats,
                          BookingLocks bookingLocks) {
        this.bookingLocks = bookingLocks;
        this.repository = repository;
        this.passengerRepository = passengerRepository;
        this.flightClient = flightClient;
        this.eventPublisher = eventPublisher;
        this.voucherService = voucherService;
        this.airlineSeats = airlineSeats;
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
        lockFlightInventory(request.getFlightId());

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
        if (flight.getDepartureTime() != null
                && flight.getDepartureTime().isBefore(LocalDateTime.now().plusMinutes(SALES_CUTOFF_MINUTES))) {
            throw new BadRequestException("Chuyến bay đã ngừng bán (đóng bán trước giờ bay " + SALES_CUTOFF_MINUTES + " phút)!");
        }

        // Kiểm tra ghế (nếu khách chọn trước) hoặc kiểm tra sức chứa khoang (nếu khách chọn lúc Check-in)
        Map<Long, SeatInfo> seatById = seats.stream()
                .collect(Collectors.toMap(SeatInfo::getId, Function.identity()));
        validatePassengerAges(request, flight);
        // Kiểm tra đầy đủ 11 quy tắc dịch vụ đặc biệt & giới hạn chuyến bay (INF<=6, WCH<=4, PETC<=2)
        SpecialServiceRules.validateGroup(
                flight,
                request.getPassengers(),
                passengerRepository.countByFlightAndPassengerType(request.getFlightId(), Passenger.INFANT, ACTIVE_STATUSES),
                passengerRepository.countByFlightAndSpecialServiceIn(request.getFlightId(), WCH_CODES, ACTIVE_STATUSES),
                passengerRepository.sumPetsByFlight(request.getFlightId(), ACTIVE_STATUSES));
        Set<Long> seatIds = new HashSet<>();
        String requiredCabin = requiredCabin(request.getFareClass());
        int unassignedRequested = 0;

        for (PassengerRequest p : request.getPassengers()) {
            if (p.getSeatId() == null) {
                if (!SpecialServiceRules.needsOwnSeat(p)) continue;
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
            if (SpecialServiceRules.isRestrictedFromExitRow(p) && SpecialServiceRules.isExitRowSeat(seat.getSeatNumber())) {
                throw new BadRequestException("Ghế " + seat.getSeatNumber()
                        + " thuộc hàng cửa thoát hiểm (hàng 5) — không áp dụng cho Trẻ em, Em bé hoặc hành khách có dịch vụ đặc biệt/thú cưng!");
            }
        }

        // Chống bán quá chỗ: kể cả đơn chỉ chọn ghế cụ thể cũng phải chừa đủ ghế cho khách chưa chọn ghế
        ensureCabinCapacity(request.getFlightId(), seats, requiredCabin, seatIds, unassignedRequested);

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
            BreakdownWithVoucher result = calculateBreakdownInternal(flight, request, userId, true,
                    request.getPassengers().stream()
                            .map(p -> p.getSeatId() == null ? null : seatById.get(p.getSeatId()).getSeatNumber())
                            .toList());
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
            for (int i = 0; i < request.getPassengers().size(); i++) {
                PassengerRequest p = request.getPassengers().get(i);
                String type = typeOf(p);
                Passenger passenger = new Passenger();
                passenger.setBookingId(booking.getId());
                passenger.setFullName(p.getFullName().trim());
                // Trẻ em, em bé không bắt buộc CCCD: cấp mã tạm vì hãng phân biệt hành khách theo (mã đặt chỗ, số giấy tờ)
                passenger.setIdNumber(p.getIdNumber() == null || p.getIdNumber().isBlank()
                        ? (Passenger.INFANT.equals(type) ? "INF" : "CHD") + "-" + (i + 1)
                        : p.getIdNumber().trim());
                passenger.setPassengerType(type);
                passenger.setGender(p.getGender());
                passenger.setDateOfBirth(p.getDateOfBirth());
                if (Passenger.INFANT.equals(type)) {
                    passenger.setGuardianName(request.getPassengers().get(p.getGuardianIndex()).getFullName().trim());
                } else {
                    passenger.setServicesDetail(ServiceCatalog.describe(request, p));
                }
                String ssr = SpecialServiceRules.normalizeSsr(p.getSpecialServiceCode());
                passenger.setSpecialServiceCode(ssr);
                passenger.setSpecialServiceNote(p.getSpecialServiceNote());
                passenger.setPregnantWeeks(p.getPregnantWeeks());
                passenger.setExtraSeatCount("EXST".equals(ssr) ? Math.max(1, p.getExtraSeatCount() == null ? 1 : p.getExtraSeatCount()) : (p.getExtraSeatCount() == null ? 0 : p.getExtraSeatCount()));
                passenger.setPetCount("PETC".equals(ssr) ? Math.max(1, p.getPetCount() == null ? 1 : p.getPetCount()) : (p.getPetCount() == null ? 0 : p.getPetCount()));
                if (p.getSeatId() != null) { // không chọn ghế thì chọn khi Check-in
                    passenger.setSeatId(p.getSeatId());
                    passenger.setSeatNumber(seatById.get(p.getSeatId()).getSeatNumber());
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
     * - Còn hạn: HỎI HÃNG CHỐT GHẾ TRƯỚC (hãng là nơi quyết định cuối cùng), hãng đồng ý mới ghi nhận thanh toán
     *   và đổi đơn sang CONFIRMED, rồi cập nhật bản sao ghế ở flight-service và đồng bộ vé sang hệ thống Check-in hãng.
     * - Hãng từ chối (ghế đã bán ở kênh khác / bị hãng khóa): chưa thu tiền, hủy đơn giữ chỗ để khách đặt lại ghế khác.
     * - Hãng không phản hồi: báo 503, đơn vẫn PENDING_PAYMENT để khách thử lại trong thời hạn giữ chỗ.
     */
    public BookingDTO pay(Long id, Long requesterId, String role, PaymentRequest request) {
        return bookingLocks.locked(id, () -> payLocked(id, requesterId, role, request));
    }

    private BookingDTO payLocked(Long id, Long requesterId, String role, PaymentRequest request) {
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
        if (flight.getDepartureTime() != null && flight.getDepartureTime().isBefore(now.plusMinutes(SALES_CUTOFF_MINUTES))) {
            throw new BadRequestException("Chuyến bay đã ngừng bán (đóng bán trước giờ bay " + SALES_CUTOFF_MINUTES
                    + " phút), không thể thanh toán!");
        }

        // Hãng có thể đã đổi giờ trong lúc đơn chờ thanh toán: vé và hồ sơ check-in lấy giờ hiện tại của chuyến
        booking.setDepartureTime(flight.getDepartureTime());
        booking.setArrivalTime(flight.getArrivalTime());

        // Kiểm tra khóa giữ ghế 10 phút trên Redis (chỉ với hành khách đã chọn ghế trước)
        for (Passenger p : passengers) {
            if (p.getSeatId() == null) continue;
            SeatInfo holdInfo = flightClient.getSeatHold(p.getSeatId(), booking.getUserId());
            if ("BLOCKED".equals(holdInfo.getStatus())) {
                // Hãng khóa ghế (sàn biết qua sự kiện flight.seat.updated): chưa thu tiền
                String reason = "Ghế " + p.getSeatNumber() + " vừa bị hãng bay khóa";
                cancelRejectedByAirline(booking, passengers, reason);
                throw new SeatRejectedException(reason + ". Đơn giữ chỗ " + booking.getBookingCode()
                        + " chưa bị trừ tiền và đã được hủy, vui lòng đặt lại với ghế khác!");
            }
            if ("BOOKED".equals(holdInfo.getStatus())) {
                // Ghế đã BOOKED: có thể của chính đơn này (lần thanh toán trước hãng đã chốt nhưng sàn không nhận được
                // trả lời vì quá thời gian chờ) hoặc của khách khác. Để hãng quyết định ở bước chốt ghế bên dưới.
                continue;
            }
            if (!holdInfo.isHeld() || !holdInfo.isHeldByCurrentUser()) {
                markExpiredAndRelease(booking, passengers);
                throw new BadRequestException("Đã hết thời gian giữ chỗ 10 phút cho ghế " + p.getSeatNumber()
                        + ". Vui lòng đặt vé lại!");
            }
        }

        // 1. Hỏi hãng chốt ghế TRƯỚC khi ghi nhận thanh toán (chỉ với hành khách đã chọn ghế trước)
        String airlineFlightId = airlineFlightId(flight);
        List<String> seatNumbers = passengers.stream()
                .filter(p -> p.getSeatId() != null && p.getSeatNumber() != null)
                .map(Passenger::getSeatNumber)
                .toList();
        if (airlineFlightId != null && !seatNumbers.isEmpty()) {
            try {
                airlineSeats.confirm(airlineFlightId, booking.getBookingCode(), seatNumbers);
            } catch (SeatRejectedException e) {
                cancelRejectedByAirline(booking, passengers, e.getMessage());
                throw new SeatRejectedException(e.getMessage() + ". Đơn giữ chỗ " + booking.getBookingCode()
                        + " chưa bị trừ tiền và đã được hủy, vui lòng đặt lại với ghế khác!");
            }
        }

        // 2. Hãng đã xác nhận: cập nhật bản sao ghế ở flight-service để sàn hiển thị ngay
        List<Long> bookedSeatIds = new ArrayList<>();
        try {
            for (Passenger p : passengers) {
                if (p.getSeatId() == null) continue;
                flightClient.updateSeatStatus(p.getSeatId(), Map.of("status", "BOOKED"));
                bookedSeatIds.add(p.getSeatId());
            }
        } catch (RuntimeException e) {
            releaseBookedSeats(bookedSeatIds);
            releaseAtAirlineQuietly(airlineFlightId, booking.getBookingCode(), seatNumbers);
            throw e;
        }

        String method = (request != null && request.getPaymentMethod() != null && !request.getPaymentMethod().isBlank())
                ? request.getPaymentMethod().trim().toUpperCase()
                : "CARD";
        booking.setStatus("CONFIRMED");
        booking.setPaidAt(now);
        booking.setPaymentMethod(method);
        booking.setPaymentReference("PAY-" + booking.getBookingCode() + "-" + (System.currentTimeMillis() % 100000));
        try {
            // Đơn đã thanh toán và lệnh gửi vé sang hãng được lưu cùng một giao dịch: không thể có cái này mà thiếu cái kia
            bookingLocks.inTransaction(() -> {
                repository.save(booking);
                eventPublisher.publishTicketSync("TICKET_ISSUED", booking, passengers, airlineFlightId);
            });
        } catch (RuntimeException e) {
            // Không lưu được đơn: trả lại ghế đã chốt ở hãng và ở bản sao của sàn
            releaseBookedSeats(bookedSeatIds);
            releaseAtAirlineQuietly(airlineFlightId, booking.getBookingCode(), seatNumbers);
            throw e;
        }

        // Thông báo cho khách & đồng bộ vé sang hệ thống Check-in của hãng bay
        eventPublisher.publish("BOOKING_SUCCESS", booking.getUserId(), booking.getBookingCode(),
                "Thanh toán thành công, mã đặt chỗ " + booking.getBookingCode() + " - chuyến "
                        + booking.getFlightNumber() + " " + booking.getDepartureCode() + " → "
                        + booking.getArrivalCode() + " lúc " + formatTime(booking.getDepartureTime())
                        + ". Quý khách có thể làm thủ tục Check-in trên trang hãng bay trước giờ bay 24 giờ.");

        return BookingDTO.of(booking, passengers);
    }

    /** Quét định kỳ các đơn PENDING_PAYMENT quá 10 phút giữ chỗ -> tự chuyển EXPIRED và nhả ghế. */
    public int expirePendingBookings() {
        List<Booking> expired = repository.findByStatusAndHoldExpiresAtBefore("PENDING_PAYMENT", LocalDateTime.now());
        for (Booking b : expired) {
            try {
                bookingLocks.locked(b.getId(), () -> {
                    // Đọc lại trong khóa: đơn có thể vừa được thanh toán hoặc hủy
                    repository.findById(b.getId())
                            .filter(fresh -> "PENDING_PAYMENT".equals(fresh.getStatus()))
                            .ifPresent(fresh -> markExpiredAndRelease(fresh,
                                    passengerRepository.findByBookingId(fresh.getId())));
                    return null;
                });
            } catch (RuntimeException e) {
                log.warn("Chưa hết hạn được đơn {}, sẽ thử lại ở lượt sau: {}", b.getBookingCode(), e.getMessage());
            }
        }
        return expired.size();
    }

    private void markExpiredAndRelease(Booking booking, List<Passenger> passengers) {
        releasePendingAtAirline(booking, passengers);
        bookingLocks.inTransaction(() -> {
            booking.setStatus("EXPIRED");
            booking.setCancelReason("Hết thời gian giữ chỗ 10 phút chưa thanh toán");
            repository.save(booking);
            voucherService.releaseForBooking(booking.getId());
        });
        releaseHeldSeats(passengers.stream().map(Passenger::getSeatId).filter(Objects::nonNull).toList(), booking.getUserId());
        eventPublisher.publish("BOOKING_EXPIRED", booking.getUserId(), booking.getBookingCode(),
                "Đơn giữ chỗ " + booking.getBookingCode() + " (chuyến " + booking.getFlightNumber()
                        + ") đã hết thời hạn 10 phút chưa thanh toán và tự động nhả ghế.");
        log.info("Đã tự động hết hạn đơn {} do quá 10 phút giữ chỗ", booking.getBookingCode());
    }

    // Đơn chưa thanh toán bị hủy / hết hạn: lỡ lần thanh toán trước hãng đã chốt ghế nhưng sàn không nhận được trả lời
    // (quá thời gian chờ) thì ghế đang BOOKED theo mã đơn này ở hãng -> nhả theo mã đặt chỗ (gọi lại nhiều lần vẫn an toàn)
    private void releasePendingAtAirline(Booking booking, List<Passenger> passengers) {
        List<String> seatNumbers = passengers.stream()
                .filter(p -> p.getSeatId() != null && p.getSeatNumber() != null)
                .map(Passenger::getSeatNumber)
                .toList();
        if (seatNumbers.isEmpty()) return;
        releaseAtAirlineQuietly(airlineFlightIdOf(booking), booking.getBookingCode(), seatNumbers);
    }

    // Hãng từ chối chốt ghế lúc thanh toán: chưa thu tiền, hủy đơn giữ chỗ và nhả ghế đang giữ ở sàn
    private void cancelRejectedByAirline(Booking booking, List<Passenger> passengers, String airlineMessage) {
        bookingLocks.inTransaction(() -> {
            booking.setStatus("CANCELLED");
            booking.setRefundAmount(BigDecimal.ZERO);
            booking.setCancelReason("Hãng từ chối chốt ghế: " + airlineMessage);
            repository.save(booking);
            voucherService.releaseForBooking(booking.getId());
        });
        releaseHeldSeats(passengers.stream().map(Passenger::getSeatId).filter(Objects::nonNull).toList(), booking.getUserId());
        eventPublisher.publish("BOOKING_CANCELLED", booking.getUserId(), booking.getBookingCode(),
                "Đơn giữ chỗ " + booking.getBookingCode() + " chưa thanh toán được vì hãng bay từ chối ghế ("
                        + airlineMessage + "). Quý khách chưa bị trừ tiền, vui lòng đặt lại với ghế khác.");
        log.warn("Hãng từ chối chốt ghế cho đơn {}: {}", booking.getBookingCode(), airlineMessage);
    }

    // Mã chuyến bên hãng (VD: VV101-2026-12-19) lấy từ externalId của chuyến đồng bộ từ hãng.
    // null = chuyến chỉ có ở sàn (dữ liệu mẫu cũ, không đến từ hãng): không có hãng để hỏi, sàn tự chốt như trước.
    private String airlineFlightId(FlightInfo flight) {
        if (flight.getExternalId() != null && !flight.getExternalId().isBlank()) {
            return flight.getExternalId();
        }
        return null;
    }

    private String airlineFlightIdOf(Booking booking) {
        try {
            return airlineFlightId(flightClient.getFlight(booking.getFlightId()));
        } catch (RuntimeException e) {
            log.warn("Không lấy được chuyến {} của đơn {}: {}", booking.getFlightId(), booking.getBookingCode(), e.getMessage());
            return null;
        }
    }

    // Bù trừ khi bước sau lỗi: nhả ghế vừa chốt ở hãng, lỗi thì chỉ ghi log (hãng vẫn giữ ghế cho đơn, cần xử lý tay)
    private void releaseAtAirlineQuietly(String airlineFlightId, String bookingCode, List<String> seatNumbers) {
        if (airlineFlightId == null || seatNumbers.isEmpty()) return;
        try {
            airlineSeats.release(airlineFlightId, bookingCode);
        } catch (RuntimeException e) {
            log.error("Không nhả được ghế {} của đơn {} ở hãng sau khi lỗi: {}", seatNumbers, bookingCode, e.getMessage());
        }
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
        int passengerCount = (int) Math.max(1, passengers.stream().filter(this::occupiesSeat).count());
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
    public BookingDTO exchange(Long id, Long requesterId, String role, ExchangeRequest request) {
        return bookingLocks.lockedTransaction(id, () -> exchangeLocked(id, requesterId, role, request));
    }

    private BookingDTO exchangeLocked(Long id, Long requesterId, String role, ExchangeRequest request) {
        if (request == null || request.getTargetFlightId() == null) {
            throw new BadRequestException("Vui lòng chọn chuyến bay mới (targetFlightId) để đổi vé!");
        }
        lockFlightInventory(request.getTargetFlightId()); // khóa trước mọi lệnh đọc DB để đếm chỗ không bị cũ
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
        if (targetFlight.getDepartureTime() == null || !targetFlight.getDepartureTime().isAfter(LocalDateTime.now().plusMinutes(SALES_CUTOFF_MINUTES))) {
            throw new BadRequestException("Chuyến bay mới đã ngừng bán, vui lòng chọn chuyến khác!");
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
        // Tuổi tính tại ngày bay: em bé đã đủ 2 tuổi ở ngày mới thì không còn được đi không ghế
        if (passengers.stream().anyMatch(p -> !occupiesSeat(p) && p.getDateOfBirth() != null
                && Period.between(p.getDateOfBirth(), newDate).getYears() >= 2)) {
            throw new BadRequestException("Em bé sẽ đủ 2 tuổi vào ngày bay mới, vui lòng chọn chuyến sớm hơn hoặc liên hệ hãng!");
        }
        String requiredCabin = requiredCabin(booking.getFareClass());
        List<SeatInfo> chosenSeats = resolveExchangeSeats(targetSeats, request.getSeatIds(),
                (int) passengers.stream().filter(this::occupiesSeat).count(), requiredCabin);

        ensureCabinCapacity(targetFlight.getId(), targetSeats, requiredCabin,
                chosenSeats.stream().map(SeatInfo::getId).collect(Collectors.toSet()), 0);

        // Hỏi hãng chốt ghế trên chuyến mới trước (hãng từ chối thì đơn giữ nguyên, khách chọn ghế khác)
        String newAirlineFlightId = airlineFlightId(targetFlight);
        List<String> newSeatNumbers = chosenSeats.stream().map(SeatInfo::getSeatNumber).toList();
        if (newAirlineFlightId != null) {
            airlineSeats.confirm(newAirlineFlightId, booking.getBookingCode(), newSeatNumbers);
        }

        // Cập nhật bản sao ghế mới ở flight-service
        List<Long> newlyBookedSeatIds = new ArrayList<>();
        try {
            for (SeatInfo seat : chosenSeats) {
                flightClient.updateSeatStatus(seat.getId(), Map.of("status", "BOOKED"));
                newlyBookedSeatIds.add(seat.getId());
            }
        } catch (RuntimeException e) {
            releaseBookedSeats(newlyBookedSeatIds);
            releaseAtAirlineQuietly(newAirlineFlightId, booking.getBookingCode(), newSeatNumbers);
            throw e;
        }
        Long oldFlightId = booking.getFlightId();

        try {
            // Lưu vết chuyến bị hủy cũ và cập nhật sang chuyến ngày mới
            booking.setExchangedFromFlightId(booking.getFlightId());
            booking.setExchangedFromFlightNumber(booking.getFlightNumber());
            booking.setExchangedFromDepartureTime(booking.getDepartureTime());
            booking.setRemindedDeparture(null); // chuyến mới cần được nhắc lại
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

            List<Passenger> seated = passengers.stream().filter(this::occupiesSeat).toList();
            for (int i = 0; i < seated.size(); i++) {
                Passenger p = seated.get(i);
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
            eventPublisher.publishTicketSync("TICKET_EXCHANGED", booking, passengers, newAirlineFlightId);

            // Nhả ghế của đơn trên chuyến cũ (đã bị hủy) ở hãng; lỗi chỉ ghi log vì chuyến cũ không còn bán
            try {
                String oldAirlineFlightId = airlineFlightId(flightClient.getFlight(oldFlightId));
                if (oldAirlineFlightId != null) {
                    airlineSeats.release(oldAirlineFlightId, booking.getBookingCode());
                }
            } catch (RuntimeException e) {
                log.warn("Chưa nhả được ghế chuyến cũ của đơn {} ở hãng: {}", booking.getBookingCode(), e.getMessage());
            }

            return BookingDTO.of(booking, passengers);
        } catch (RuntimeException e) {
            releaseBookedSeats(newlyBookedSeatIds);
            releaseAtAirlineQuietly(newAirlineFlightId, booking.getBookingCode(), newSeatNumbers);
            throw e;
        }
    }

    // Hủy vé:
    // - PENDING_PAYMENT (chưa thanh toán) -> CANCELLED (nhả ghế giữ chỗ Redis, không hoàn tiền)
    // - CONFIRMED / EXCHANGED (đã thanh toán) -> REFUND_PENDING (trả ghế + đồng bộ hủy check-in hãng + chờ duyệt hoàn tiền 80%)
    public BookingDTO cancel(Long id, Long requesterId, String role, String reason) {
        return bookingLocks.lockedTransaction(id, () -> cancelLocked(id, requesterId, role, reason));
    }

    private BookingDTO cancelLocked(Long id, Long requesterId, String role, String reason) {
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
        // Vé đã thanh toán: không hủy trong giờ làm thủ tục cuối (hành lý, danh sách hành khách đã/đang chốt)
        if (isPaid && booking.getDepartureTime() != null
                && booking.getDepartureTime().isBefore(LocalDateTime.now().plusMinutes(SALES_CUTOFF_MINUTES))) {
            throw new BadRequestException("Không thể hủy vé trong " + SALES_CUTOFF_MINUTES + " phút trước giờ bay!");
        }

        String normalizedReason = (reason != null && !reason.trim().isEmpty())
                ? reason.trim()
                : ("ADMIN".equals(role) ? "Quản trị viên hủy đơn" : "Khách hàng yêu cầu hủy vé");
        booking.setCancelReason(normalizedReason);
        booking.setExchangeEligible(false);

        List<Passenger> passengers = passengerRepository.findByBookingId(id);
        List<Long> seatIds = passengers.stream().map(Passenger::getSeatId).filter(Objects::nonNull).toList();
        if (isPending) {
            releasePendingAtAirline(booking, passengers);
            booking.setStatus("CANCELLED");
            booking.setRefundAmount(BigDecimal.ZERO);
            repository.save(booking);
            voucherService.releaseForBooking(booking.getId());
            releaseHeldSeats(seatIds, booking.getUserId());
            eventPublisher.publish("BOOKING_CANCELLED", booking.getUserId(), booking.getBookingCode(),
                    "Đơn giữ chỗ " + booking.getBookingCode() + " đã được hủy (" + normalizedReason + ").");
        } else {
            // Nhả ghế ở hãng TRƯỚC: hãng không phản hồi thì báo lỗi, đơn giữ nguyên để khách thử lại sau
            String cancelAirlineFlightId = airlineFlightId(flightClient.getFlight(booking.getFlightId()));
            if (cancelAirlineFlightId != null) {
                airlineSeats.release(cancelAirlineFlightId, booking.getBookingCode());
            }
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
    public BookingDTO approveRefund(Long id, String role, String refundReference) {
        return bookingLocks.lockedTransaction(id, () -> approveRefundLocked(id, role, refundReference));
    }

    private BookingDTO approveRefundLocked(Long id, String role, String refundReference) {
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

    // Xếp hàng các lượt đặt/đổi trên cùng một chuyến, giữ khóa đến khi giao dịch commit/rollback.
    // Chỉ đúng khi chạy một instance booking-service.
    private void lockFlightInventory(Long flightId) {
        ReentrantLock lock = flightLocks.computeIfAbsent(flightId, k -> new ReentrantLock());
        lock.lock();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                lock.unlock();
            }
        });
    }

    // Ghế còn trống (không tính ghế đang chọn) phải đủ cho khách chưa chọn ghế: cả cũ lẫn đang đặt
    private void ensureCabinCapacity(Long flightId, List<SeatInfo> seats, String cabin,
                                     Set<Long> chosenSeatIds, int unassignedRequested) {
        long free = seats.stream()
                .filter(s -> "AVAILABLE".equals(s.getStatus()) && !chosenSeatIds.contains(s.getId()))
                .filter(s -> s.getSeatClass() == null || cabin.equals(s.getSeatClass()))
                .count();
        List<String> fareClasses = "BUSINESS".equals(cabin) ? List.of("business") : List.of("eco", "deluxe", "premium");
        long unassigned = passengerRepository.countUnassignedByFlightAndCabin(
                flightId, fareClasses, List.of("PENDING_PAYMENT", "CONFIRMED", "EXCHANGED"));
        if (free - unassigned < unassignedRequested) {
            throw new BadRequestException("Chuyến bay không còn đủ chỗ trống cho hạng "
                    + ("BUSINESS".equals(cabin) ? "thương gia" : "phổ thông") + "!");
        }
    }

    private boolean occupiesSeat(Passenger p) {
        return !Passenger.INFANT.equalsIgnoreCase(p.getPassengerType())
                || p.getExtraSeatCount() > 0
                || "EXST".equalsIgnoreCase(p.getSpecialServiceCode());
    }

    private static String typeOf(PassengerRequest p) {
        return p.getType() == null || p.getType().isBlank() ? Passenger.ADULT : p.getType().trim().toUpperCase();
    }

    // Tuổi tính theo ngày bay: người lớn từ 12, trẻ em 2 đến dưới 12, em bé dưới 2
    private void validatePassengerAges(BookingRequest request, FlightInfo flight) {
        LocalDate flightDate = flight.getDepartureTime() != null ? flight.getDepartureTime().toLocalDate() : LocalDate.now();
        for (PassengerRequest p : request.getPassengers()) {
            if (p.getDateOfBirth() == null) continue;
            if (p.getDateOfBirth().isAfter(LocalDate.now())) {
                throw new BadRequestException("Ngày sinh của " + p.getFullName().trim() + " không hợp lệ!");
            }
            int age = Period.between(p.getDateOfBirth(), flightDate).getYears();
            boolean ok = switch (typeOf(p)) {
                case Passenger.INFANT -> age < 2;
                case Passenger.CHILD -> age >= 2 && age < 12;
                default -> age >= 12;
            };
            if (!ok) {
                throw new BadRequestException("Ngày sinh của " + p.getFullName().trim()
                        + " không khớp loại hành khách (người lớn từ 12 tuổi, trẻ em 2 đến dưới 12, em bé dưới 2 tính tại ngày bay)!");
            }
        }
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
        List<String> seatNumbers = List.of();
        if (request.getPassengers() != null && request.getPassengers().stream().anyMatch(p -> p.getSeatId() != null)) {
            Map<Long, SeatInfo> byId = flightClient.getSeats(request.getFlightId()).stream()
                    .collect(Collectors.toMap(SeatInfo::getId, Function.identity()));
            seatNumbers = request.getPassengers().stream()
                    .map(p -> byId.containsKey(p.getSeatId()) ? byId.get(p.getSeatId()).getSeatNumber() : null)
                    .toList();
        }
        return calculateBreakdownInternal(flight, request, null, false, seatNumbers).breakdown();
    }

    private record BreakdownWithVoucher(PriceBreakdown breakdown, VoucherService.AppliedVoucher appliedVoucher) {}

    // Tổng tiền do SÀN quyết định = Giá vé sàn theo hạng (đã giảm nếu có voucher) + Phí dịch vụ/quản trị + Phí sân bay + Thuế VAT + Dịch vụ thêm
    private BreakdownWithVoucher calculateBreakdownInternal(FlightInfo flight, BookingRequest request, Long userId,
                                                            boolean strictVoucher, List<String> seatNumbers) {
        PricingPolicyInfo policy = fetchPricingPolicy();
        List<PassengerRequest> requested = request.getPassengers() == null || request.getPassengers().isEmpty()
                ? List.of(new PassengerRequest())
                : request.getPassengers();
        String fareClass = request.getFareClass().toLowerCase();
        BigDecimal unitFare = flight.getPrice() != null ? flight.getPrice() : BigDecimal.ZERO;
        long adultFare = Math.round(unitFare.doubleValue() * FARE_MULTIPLIER.get(fareClass));
        long serviceFeePerPax = (policy.getPlatformServiceFee() == null ? 0L : policy.getPlatformServiceFee().longValue())
                + (policy.getAdminFee() == null ? 0L : policy.getAdminFee().longValue());
        long airportFeePerPax = policy.getAirportFee() == null ? 0L : policy.getAirportFee().longValue();

        // Trẻ em: 85% giá vé người lớn, phí sân bay một nửa. Em bé ngồi cùng người lớn, không thu thêm.
        List<PriceBreakdown.Line> lines = new ArrayList<>();
        long rawBaseTicket = 0;
        long totalServiceFee = 0;
        long totalAirportFee = 0;
        long services = 0;
        for (int i = 0; i < requested.size(); i++) {
            PassengerRequest p = requested.get(i);
            String type = typeOf(p);
            boolean infant = Passenger.INFANT.equals(type);
            boolean child = Passenger.CHILD.equals(type);
            long fare = infant ? 0 : child ? Math.round(adultFare * CHILD_FARE_RATE) : adultFare;
            long serviceFee = infant ? 0 : serviceFeePerPax;
            long airportFee = infant ? 0 : child ? Math.round(airportFeePerPax / 2.0) : airportFeePerPax;
            ServiceCatalog.Charge charge = infant ? ServiceCatalog.Charge.NONE
                    : ServiceCatalog.price(request, p, i < seatNumbers.size() ? seatNumbers.get(i) : null);
            String ssr = SpecialServiceRules.normalizeSsr(p.getSpecialServiceCode());
            int exst = "EXST".equals(ssr) ? Math.max(1, p.getExtraSeatCount() == null ? 1 : p.getExtraSeatCount())
                    : (p.getExtraSeatCount() == null ? 0 : Math.max(0, p.getExtraSeatCount()));
            int pets = "PETC".equals(ssr) ? Math.max(1, p.getPetCount() == null ? 1 : p.getPetCount())
                    : (p.getPetCount() == null ? 0 : Math.max(0, p.getPetCount()));
            long ssrExtras = exst * adultFare
                    + pets * PET_FEE_VND
                    + ("SKYM".equals(ssr) ? SKY_MATE_FEE_VND : 0L);
            rawBaseTicket += fare;
            totalServiceFee += serviceFee;
            totalAirportFee += airportFee;
            services += charge.total() + ssrExtras;
            lines.add(new PriceBreakdown.Line(type, BigDecimal.valueOf(fare), BigDecimal.valueOf(serviceFee),
                    BigDecimal.valueOf(airportFee), BigDecimal.valueOf(charge.baggage()),
                    BigDecimal.valueOf(charge.extras() + ssrExtras),
                    BigDecimal.valueOf(charge.insurance()), BigDecimal.valueOf(charge.seat())));
        }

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

        BigDecimal vatRate = policy.getVatRate() != null ? policy.getVatRate() : BigDecimal.valueOf(10.0);
        long tax = Math.round((baseTicket + totalServiceFee) * (vatRate.doubleValue() / 100.0));
        long grandTotal = baseTicket + totalServiceFee + totalAirportFee + tax + services;

        PriceBreakdown breakdown = new PriceBreakdown(
                unitFare,
                fareClass,
                requested.size(),
                BigDecimal.valueOf(baseTicket),
                voucherCode,
                BigDecimal.valueOf(discountAmount),
                BigDecimal.valueOf(totalServiceFee),
                BigDecimal.valueOf(totalAirportFee),
                vatRate,
                BigDecimal.valueOf(tax),
                BigDecimal.valueOf(services),
                BigDecimal.valueOf(grandTotal),
                lines);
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
        validatePassengerGroup(request.getPassengers());
    }

    // Tối đa 9 người; trẻ em, em bé phải đi cùng người lớn; mỗi người lớn kèm tối đa 1 em bé; không trùng CCCD
    private static void validatePassengerGroup(List<PassengerRequest> passengers) {
        if (passengers.size() > MAX_PASSENGERS) {
            throw new BadRequestException("Mỗi đơn tối đa " + MAX_PASSENGERS + " hành khách!");
        }
        Set<String> idNumbers = new HashSet<>();
        List<Integer> adults = new ArrayList<>();
        for (int i = 0; i < passengers.size(); i++) {
            PassengerRequest p = passengers.get(i);
            String type = typeOf(p);
            if (!List.of(Passenger.ADULT, Passenger.CHILD, Passenger.INFANT).contains(type)) {
                throw new BadRequestException("Loại hành khách không hợp lệ: " + p.getType());
            }
            if (p.getFullName() == null || p.getFullName().isBlank()) {
                throw new BadRequestException("Mỗi hành khách cần họ tên!");
            }
            boolean hasId = p.getIdNumber() != null && !p.getIdNumber().isBlank();
            if (Passenger.ADULT.equals(type)) {
                adults.add(i);
                if (!hasId) {
                    throw new BadRequestException("Hành khách người lớn cần CCCD/passport!");
                }
            } else if (p.getDateOfBirth() == null) {
                throw new BadRequestException("Trẻ em và em bé cần ngày sinh!");
            }
            if (hasId && !idNumbers.add(p.getIdNumber().trim().toUpperCase())) {
                throw new BadRequestException("Số CCCD/passport " + p.getIdNumber().trim() + " bị trùng giữa các hành khách!");
            }
        }
        boolean allUnaccompanied = passengers.stream().allMatch(p -> {
            String ssr = SpecialServiceRules.normalizeSsr(p.getSpecialServiceCode());
            return "UMNR".equals(ssr) || "YPTA".equals(ssr);
        });
        if (adults.isEmpty() && !allUnaccompanied) {
            throw new BadRequestException("Trẻ em và em bé phải đi cùng ít nhất 1 người lớn (hoặc đăng ký dịch vụ UMNR/YPTA đặt trước 24 giờ)!");
        }
        Set<Integer> carrying = new HashSet<>();
        for (PassengerRequest p : passengers) {
            if (!Passenger.INFANT.equals(typeOf(p))) continue;
            if (p.getSeatId() != null && !SpecialServiceRules.needsOwnSeat(p)) {
                throw new BadRequestException("Em bé ngồi cùng người lớn, không chọn ghế riêng (hãy chọn dịch vụ EXST nếu muốn mua thêm ghế)!");
            }
            if (p.getGuardianIndex() == null) {
                p.setGuardianIndex(adults.stream().filter(i -> !carrying.contains(i)).findFirst()
                        .orElseThrow(() -> new BadRequestException("Mỗi người lớn chỉ kèm được 1 em bé!")));
            }
            if (!adults.contains(p.getGuardianIndex())) {
                throw new BadRequestException("Người đi kèm em bé phải là người lớn trong đơn!");
            }
            if (!carrying.add(p.getGuardianIndex())) {
                throw new BadRequestException("Mỗi người lớn chỉ kèm được 1 em bé!");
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
