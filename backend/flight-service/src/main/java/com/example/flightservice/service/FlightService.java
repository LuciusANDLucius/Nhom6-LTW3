package com.example.flightservice.service;

import com.example.flightservice.exception.AirportNotFoundException;
import com.example.flightservice.exception.BadRequestException;
import com.example.flightservice.exception.FlightNotFoundException;
import com.example.flightservice.exception.SeatNotFoundException;
import com.example.flightservice.dto.FlightDTO;
import com.example.flightservice.model.Airport;
import com.example.flightservice.model.Flight;
import com.example.flightservice.model.Seat;
import com.example.flightservice.repository.AirportRepository;
import com.example.flightservice.repository.FlightRepository;
import com.example.flightservice.repository.SeatRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class FlightService {
    // Ngừng bán vé 60 phút trước giờ bay
    private static final long SALES_CUTOFF_MINUTES = 60;
    private static final Set<String> VALID_FLIGHT_STATUSES = Set.of("SCHEDULED", "DELAYED", "CANCELLED");
    private static final Set<String> VALID_SEAT_STATUSES = Set.of("AVAILABLE", "HELD", "BOOKED", "BLOCKED");

    private final FlightRepository repository;
    private final AirportRepository airportRepository;
    private final SeatRepository seatRepository;
    private final SeatHoldService seatHoldService;
    private final PricingPolicyService pricingPolicyService;

    public FlightService(FlightRepository repository,
                         AirportRepository airportRepository,
                         SeatRepository seatRepository,
                         SeatHoldService seatHoldService,
                         PricingPolicyService pricingPolicyService) {
        this.repository = repository;
        this.airportRepository = airportRepository;
        this.seatRepository = seatRepository;
        this.seatHoldService = seatHoldService;
        this.pricingPolicyService = pricingPolicyService;
    }

    // Xóa cache tìm chuyến (gọi sau mỗi đợt đồng bộ từ hãng)
    @CacheEvict(value = "flightSearch", allEntries = true)
    public void evictSearchCache() {
    }

    public List<Flight> getAll() {
        return repository.findAll();
    }

    // Danh sách chuyến bay kèm mã sân bay và số ghế trống
    public List<FlightDTO> getAllDto() {
        return repository.findAll().stream().map(this::toDto).toList();
    }

    public FlightDTO getDtoById(Long id) {
        return toDto(getById(id));
    }

    // Tìm chuyến trong DB theo tuyến (mã sân bay) và ngày cất cánh; kết quả được cache trong Redis 60 giây
    @Cacheable(value = "flightSearch", key = "#from.trim().toUpperCase() + '-' + #to.trim().toUpperCase() + '-' + #date")
    public List<FlightDTO> search(String from, String to, LocalDate date) {
        Airport dep = airportRepository.findByCode(from.trim().toUpperCase()).orElse(null);
        Airport arr = airportRepository.findByCode(to.trim().toUpperCase()).orElse(null);
        if (dep == null || arr == null) {
            return List.of();
        }
        return repository
                .findByDepartureAirportIdAndArrivalAirportIdAndDepartureTimeBetweenOrderByDepartureTime(
                        dep.getId(), arr.getId(), date.atStartOfDay(), date.plusDays(1).atStartOfDay())
                .stream()
                .filter(f -> f.getDepartureTime().isAfter(LocalDateTime.now().plusMinutes(SALES_CUTOFF_MINUTES)))   // ngừng bán trước giờ bay
                .map(this::toDto).toList();
    }

    // Tìm chuyến theo tuyến và khoảng ngày (phục vụ chính sách đổi vé sang ngày khác cùng tuyến)
    public List<FlightDTO> searchRange(String from, String to, LocalDate dateFrom, LocalDate dateTo) {
        Airport dep = airportRepository.findByCode(from.trim().toUpperCase()).orElse(null);
        Airport arr = airportRepository.findByCode(to.trim().toUpperCase()).orElse(null);
        if (dep == null || arr == null || dateFrom == null || dateTo == null || dateTo.isBefore(dateFrom)) {
            return List.of();
        }
        LocalDateTime now = LocalDateTime.now();
        return repository
                .findByDepartureAirportIdAndArrivalAirportIdAndDepartureTimeBetweenOrderByDepartureTime(
                        dep.getId(), arr.getId(), dateFrom.atStartOfDay(), dateTo.plusDays(1).atStartOfDay())
                .stream()
                .filter(f -> f.getDepartureTime().isAfter(now.plusMinutes(SALES_CUTOFF_MINUTES)))
                .map(this::toDto).toList();
    }

    private FlightDTO toDto(Flight f) {
        String depCode = airportRepository.findById(f.getDepartureAirportId()).map(Airport::getCode).orElse(null);
        String arrCode = airportRepository.findById(f.getArrivalAirportId()).map(Airport::getCode).orElse(null);
        int business = (int) seatRepository.countByFlightIdAndStatusAndSeatClass(f.getId(), "AVAILABLE", "BUSINESS");
        int economy = (int) seatRepository.countByFlightIdAndStatusAndSeatClass(f.getId(), "AVAILABLE", "ECONOMY");
        return FlightDTO.of(f, depCode, arrCode, business, economy, pricingPolicyService.getCurrent());
    }

    /**
     * Admin sàn quyết định giá bán riêng cho 1 chuyến (hoặc truyền null để quay về công thức chung từ giá gốc hãng).
     */
    @CacheEvict(value = "flightSearch", allEntries = true)
    @Transactional
    public FlightDTO updatePlatformPrice(Long id, BigDecimal platformPrice) {
        Flight flight = getById(id);
        if (platformPrice != null) {
            if (platformPrice.compareTo(BigDecimal.valueOf(1000)) < 0) {
                throw new BadRequestException("Giá bán sàn phải tối thiểu 1.000 VND");
            }
            BigDecimal airlineBase = flight.getAirlineBaseFare() != null ? flight.getAirlineBaseFare() : flight.getPrice();
            if (airlineBase != null && platformPrice.compareTo(airlineBase) <= 0) {
                throw new BadRequestException(
                        "Giá bán sàn phải lớn hơn giá gốc của hãng (" + airlineBase.stripTrailingZeros().toPlainString() + " VND)!");
            }
            flight.setPlatformPrice(platformPrice);
            flight.setPrice(platformPrice);
        } else {
            flight.setPlatformPrice(null);
            BigDecimal base = flight.getAirlineBaseFare() != null ? flight.getAirlineBaseFare() : flight.getPrice();
            flight.setPrice(pricingPolicyService.getCurrent().computePlatformFare(base));
        }
        return toDto(repository.save(flight));
    }

    public Flight getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new FlightNotFoundException("Không tìm thấy Flight có id = " + id));
    }

    @CacheEvict(value = "flightSearch", allEntries = true)
    @Transactional
    public Flight create(Flight flight) {
        validateFlight(flight);
        if (flight.getStatus() == null || flight.getStatus().isBlank()) {
            flight.setStatus("SCHEDULED");
        } else {
            flight.setStatus(normalizeFlightStatus(flight.getStatus()));
        }
        Flight saved = repository.save(flight);
        createDefaultSeatsIfEmpty(saved.getId());
        return saved;
    }

    @CacheEvict(value = "flightSearch", allEntries = true)
    @Transactional
    public Flight update(Long id, Flight updated) {
        Flight existing = getById(id);
        validateFlight(updated);
        existing.setFlightNumber(updated.getFlightNumber().trim().toUpperCase());
        existing.setAirline(updated.getAirline().trim());
        existing.setDepartureAirportId(updated.getDepartureAirportId());
        existing.setArrivalAirportId(updated.getArrivalAirportId());
        existing.setDepartureTime(updated.getDepartureTime());
        existing.setArrivalTime(updated.getArrivalTime());
        existing.setPrice(updated.getPrice());
        if (updated.getStatus() != null && !updated.getStatus().isBlank()) {
            existing.setStatus(normalizeFlightStatus(updated.getStatus()));
        }
        return repository.save(existing);
    }

    @CacheEvict(value = "flightSearch", allEntries = true)
    public Flight updateStatus(Long id, String status) {
        Flight flight = getById(id);
        flight.setStatus(normalizeFlightStatus(status));
        return repository.save(flight);
    }

    @CacheEvict(value = "flightSearch", allEntries = true)
    @Transactional
    public void delete(Long id) {
        getById(id);
        seatRepository.deleteByFlightId(id);
        repository.deleteById(id);
    }

    public List<Seat> getSeatsByFlightId(Long flightId) {
        getById(flightId);
        List<Seat> seats = seatRepository.findByFlightIdOrderBySeatNumberAsc(flightId);
        seatHoldService.markHeldSeats(seats);
        return seats;
    }

    @CacheEvict(value = "flightSearch", allEntries = true)
    public Seat updateSeatStatus(Long seatId, String status) {
        Seat seat = seatRepository.findById(seatId)
                .orElseThrow(() -> new SeatNotFoundException("Không tìm thấy Seat có id = " + seatId));
        if (status == null || !VALID_SEAT_STATUSES.contains(status.trim().toUpperCase())) {
            throw new BadRequestException("Trạng thái ghế phải là: AVAILABLE, HELD, BOOKED hoặc BLOCKED");
        }
        seat.setStatus(status.trim().toUpperCase());
        Seat saved = seatRepository.save(seat);
        seatHoldService.clear(seatId);   // ghế đã đổi trạng thái thì bỏ khóa giữ chỗ
        return saved;
    }

    /**
     * Áp dụng sự kiện đổi trạng thái ghế từ Hãng bay (airline-api -> RabbitMQ).
     * Trả về true nếu tìm thấy và cập nhật thành công.
     */
    @CacheEvict(value = "flightSearch", allEntries = true)
    @Transactional
    public boolean applyAirlineSeatUpdate(String externalFlightId, String flightNumber,
                                          LocalDate flightDate, String seatNumber, String status) {
        if (seatNumber == null || status == null || !VALID_SEAT_STATUSES.contains(status.trim().toUpperCase())) {
            return false;
        }
        Flight flight = externalFlightId != null
                ? repository.findByExternalId(externalFlightId).orElse(null)
                : null;
        if (flight == null && flightNumber != null && flightDate != null) {
            List<Flight> sameDay = repository.findByFlightNumberAndDepartureTimeBetween(
                    flightNumber.trim().toUpperCase(),
                    flightDate.atStartOfDay(),
                    flightDate.plusDays(1).atStartOfDay());
            if (!sameDay.isEmpty()) {
                flight = sameDay.get(0);
            }
        }
        if (flight == null) {
            return false;
        }
        createDefaultSeatsIfEmpty(flight.getId());
        Seat seat = seatRepository.findByFlightIdAndSeatNumber(flight.getId(), seatNumber.trim().toUpperCase())
                .orElse(null);
        if (seat == null) {
            return false;
        }
        seat.setStatus(status.trim().toUpperCase());
        seatRepository.save(seat);
        seatHoldService.clear(seat.getId());
        return true;
    }

    /**
     * Sinh sơ đồ ghế 10 hàng x 6 cột (A-F) cho chuyến bay: hàng 1-2 BUSINESS, còn lại ECONOMY.
     * Chỉ bổ sung ghế còn thiếu nên chuyến cũ chỉ có 12 ghế cũng được bổ sung đủ.
     */
    public void createDefaultSeatsIfEmpty(Long flightId) {
        Set<String> existing = seatRepository.findByFlightId(flightId).stream()
                .map(Seat::getSeatNumber).collect(java.util.stream.Collectors.toSet());
        List<Seat> seats = new ArrayList<>();
        String[] columns = {"A", "B", "C", "D", "E", "F"};
        for (int row = 1; row <= 10; row++) {
            String seatClass = row <= 2 ? "BUSINESS" : "ECONOMY";
            for (String col : columns) {
                if (existing.contains(row + col)) {
                    continue;
                }
                Seat seat = new Seat();
                seat.setFlightId(flightId);
                seat.setSeatNumber(row + col);
                seat.setSeatClass(seatClass);
                seat.setStatus("AVAILABLE");
                seats.add(seat);
            }
        }
        seatRepository.saveAll(seats);
    }

    private void validateFlight(Flight flight) {
        if (flight.getFlightNumber() == null || flight.getFlightNumber().isBlank()) {
            throw new BadRequestException("Số hiệu chuyến bay không được để trống!");
        }
        if (flight.getAirline() == null || flight.getAirline().isBlank()) {
            throw new BadRequestException("Hãng hàng không không được để trống!");
        }
        if (flight.getDepartureAirportId() == null || flight.getArrivalAirportId() == null) {
            throw new BadRequestException("Vui lòng chọn sân bay đi và sân bay đến!");
        }
        if (flight.getDepartureAirportId().equals(flight.getArrivalAirportId())) {
            throw new BadRequestException("Sân bay cất cánh và sân bay hạ cánh không được trùng nhau!");
        }
        if (!airportRepository.existsById(flight.getDepartureAirportId())) {
            throw new AirportNotFoundException("Không tìm thấy sân bay đi id = " + flight.getDepartureAirportId());
        }
        if (!airportRepository.existsById(flight.getArrivalAirportId())) {
            throw new AirportNotFoundException("Không tìm thấy sân bay đến id = " + flight.getArrivalAirportId());
        }
        if (flight.getDepartureTime() == null || flight.getArrivalTime() == null) {
            throw new BadRequestException("Vui lòng nhập đầy đủ thời gian cất cánh và hạ cánh!");
        }
        if (!flight.getArrivalTime().isAfter(flight.getDepartureTime())) {
            throw new BadRequestException("Thời gian hạ cánh phải sau thời gian cất cánh!");
        }
        if (flight.getPrice() == null || flight.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Giá vé phải lớn hơn 0!");
        }
        flight.setFlightNumber(flight.getFlightNumber().trim().toUpperCase());
        flight.setAirline(flight.getAirline().trim());
    }

    private String normalizeFlightStatus(String status) {
        if (status == null || !VALID_FLIGHT_STATUSES.contains(status.trim().toUpperCase())) {
            throw new BadRequestException("Trạng thái chuyến bay phải là: SCHEDULED, DELAYED hoặc CANCELLED");
        }
        return status.trim().toUpperCase();
    }
}
