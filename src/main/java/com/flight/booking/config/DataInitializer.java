package com.flight.booking.config;

import com.flight.booking.dto.FareBreakdownDTO;
import com.flight.booking.entity.*;
import com.flight.booking.repository.*;
import com.flight.booking.service.TaxFeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final AirlineRepository airlineRepository;
    private final AirportRepository airportRepository;
    private final AirplaneRepository airplaneRepository;
    private final FlightRepository flightRepository;
    private final FlightSeatClassRepository seatClassRepository;
    private final BookingRepository bookingRepository;
    private final TicketRepository ticketRepository;
    private final PromotionRepository promotionRepository;
    private final TaxFeeConfigRepository taxFeeConfigRepository;
    private final TaxFeeService taxFeeService;

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            seedInitialData();
        }
        // Đảm bảo dữ liệu cấu hình thuế & chi phí từng sân bay luôn được nạp đầy đủ
        seedOrUpgradeAirportCostsAndTaxConfigs();
    }

    private void seedInitialData() {
        System.out.println(">>> Đang khởi tạo dữ liệu mẫu cho hệ thống đặt vé máy bay...");

        // 1. Tạo Users
        User admin = new User("admin", "admin123", "Quản trị viên Hệ thống", "admin@flight.com", "0901234567", "ADMIN", "ACTIVE");
        User staff = new User("staff", "staff123", "Nhân viên Điều hành", "staff@flight.com", "0912345678", "STAFF", "ACTIVE");
        User customer = new User("customer", "123456", "Nguyễn Văn An", "customer@gmail.com", "0987654321", "USER", "ACTIVE");
        userRepository.save(admin);
        userRepository.save(staff);
        userRepository.save(customer);

        // 2. Tạo Hãng hàng không
        Airline vna = new Airline("VN", "Vietnam Airlines", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/Vietnam_Airlines_logo.svg/320px-Vietnam_Airlines_logo.svg.png", "Việt Nam", "ACTIVE");
        Airline vja = new Airline("VJ", "Vietjet Air", "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/VietJet_Air_logo.svg/320px-VietJet_Air_logo.svg.png", "Việt Nam", "ACTIVE");
        Airline bba = new Airline("QH", "Bamboo Airways", "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Bamboo_Airways_logo.svg/320px-Bamboo_Airways_logo.svg.png", "Việt Nam", "ACTIVE");
        Airline vta = new Airline("VU", "Vietravel Airlines", "https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Vietravel_Airlines_Logo.svg/320px-Vietravel_Airlines_Logo.svg.png", "Việt Nam", "ACTIVE");
        airlineRepository.save(vna);
        airlineRepository.save(vja);
        airlineRepository.save(bba);
        airlineRepository.save(vta);

        // 3. Tạo Sân bay kèm biểu phí chi tiết từng sân bay
        Airport sgn = new Airport("SGN", "Sân bay Quốc tế Tân Sơn Nhất", "TP. Hồ Chí Minh", "Việt Nam",
                "GROUP_A", 100000.0, 20000.0, 50000.0, 35000.0, "ACTIVE");
        Airport han = new Airport("HAN", "Sân bay Quốc tế Nội Bài", "Hà Nội", "Việt Nam",
                "GROUP_A", 100000.0, 20000.0, 50000.0, 35000.0, "ACTIVE");
        Airport dad = new Airport("DAD", "Sân bay Quốc tế Đà Nẵng", "Đà Nẵng", "Việt Nam",
                "GROUP_A", 100000.0, 20000.0, 45000.0, 30000.0, "ACTIVE");
        Airport cxr = new Airport("CXR", "Sân bay Quốc tế Cam Ranh", "Khánh Hòa", "Việt Nam",
                "GROUP_A", 100000.0, 20000.0, 40000.0, 30000.0, "ACTIVE");
        Airport pqc = new Airport("PQC", "Sân bay Quốc tế Phú Quốc", "Kiên Giang", "Việt Nam",
                "GROUP_A", 100000.0, 20000.0, 40000.0, 30000.0, "ACTIVE");
        Airport vca = new Airport("VCA", "Sân bay Quốc tế Cần Thơ", "Cần Thơ", "Việt Nam",
                "GROUP_B", 80000.0, 20000.0, 30000.0, 25000.0, "ACTIVE");
        Airport hph = new Airport("HPH", "Sân bay Quốc tế Cát Bi", "Hải Phòng", "Việt Nam",
                "GROUP_B", 80000.0, 20000.0, 30000.0, 25000.0, "ACTIVE");
        Airport vii = new Airport("VII", "Sân bay Quốc tế Vinh", "Nghệ An", "Việt Nam",
                "GROUP_C", 60000.0, 15000.0, 25000.0, 20000.0, "ACTIVE");
        airportRepository.save(sgn);
        airportRepository.save(han);
        airportRepository.save(dad);
        airportRepository.save(cxr);
        airportRepository.save(pqc);
        airportRepository.save(vca);
        airportRepository.save(hph);
        airportRepository.save(vii);

        // 4. Tạo Máy bay
        Airplane plane1 = new Airplane("VN-A891", "Boeing 787-9 Dreamliner", 311, vna, "ACTIVE");
        Airplane plane2 = new Airplane("VN-A628", "Airbus A350-900", 305, vna, "ACTIVE");
        Airplane plane3 = new Airplane("VN-A656", "Airbus A321neo", 230, vja, "ACTIVE");
        Airplane plane4 = new Airplane("VN-A521", "Airbus A320-200", 180, vja, "ACTIVE");
        Airplane plane5 = new Airplane("VN-A588", "Boeing 787-9", 294, bba, "ACTIVE");
        Airplane plane6 = new Airplane("VN-A278", "Airbus A321-200", 220, vta, "ACTIVE");
        airplaneRepository.save(plane1);
        airplaneRepository.save(plane2);
        airplaneRepository.save(plane3);
        airplaneRepository.save(plane4);
        airplaneRepository.save(plane5);
        airplaneRepository.save(plane6);

        // 5. Tạo Chuyến bay
        LocalDateTime now = LocalDateTime.now();
        Flight f1 = new Flight("VN210", vna, sgn, han, plane1,
                now.plusHours(3), now.plusHours(5).plusMinutes(10),
                1500000.0, "SCHEDULED", "Chuyến bay trục Bắc - Nam tiêu chuẩn dịch vụ 4 sao.");
        Flight f2 = new Flight("VJ162", vja, sgn, han, plane3,
                now.plusHours(6), now.plusHours(8).plusMinutes(15),
                990000.0, "SCHEDULED", "Giá vé tiết kiệm, tiện nghi hiện đại.");
        Flight f3 = new Flight("QH124", bba, han, dad, plane5,
                now.plusHours(12), now.plusHours(13).plusMinutes(25),
                1150000.0, "SCHEDULED", "Dịch vụ hàng không hiếu khách.");
        Flight f4 = new Flight("VN340", vna, sgn, pqc, plane2,
                now.plusDays(1).plusHours(2), now.plusDays(1).plusHours(3),
                1250000.0, "SCHEDULED", "Tuyến du lịch đảo ngọc Phú Quốc.");
        Flight f5 = new Flight("VU224", vta, sgn, cxr, plane6,
                now.plusDays(1).plusHours(5), now.plusDays(1).plusHours(6).plusMinutes(10),
                890000.0, "SCHEDULED", "Tuyến nghỉ dưỡng biển Nha Trang.");
        Flight f6 = new Flight("VN118", vna, han, sgn, plane1,
                now.minusHours(4), now.minusHours(1).plusMinutes(50),
                1500000.0, "ARRIVED", "Đã hạ cánh đúng giờ tại Tân Sơn Nhất.");

        flightRepository.save(f1);
        flightRepository.save(f2);
        flightRepository.save(f3);
        flightRepository.save(f4);
        flightRepository.save(f5);
        flightRepository.save(f6);

        initSeatClasses(f1, 260, 51, 1500000.0, 3300000.0);
        initSeatClasses(f2, 200, 30, 990000.0, 2178000.0);
        initSeatClasses(f3, 250, 44, 1150000.0, 2530000.0);
        initSeatClasses(f4, 250, 55, 1250000.0, 2750000.0);
        initSeatClasses(f5, 190, 30, 890000.0, 1958000.0);
        initSeatClasses(f6, 260, 51, 1500000.0, 3300000.0);

        // 6. Tạo Đơn đặt vé (Bookings) & Vé (Tickets)
        Booking b1 = new Booking("VN892182", customer, "Nguyễn Văn An", "customer@gmail.com", "0987654321",
                3700000.0, "PAID", "VNPAY", "Đặt vé đi công tác Hà Nội.");
        bookingRepository.save(b1);

        Ticket t1 = new Ticket(b1, f1, "Nguyễn Văn An", "079090123456", "ADULT", "14A", "ECONOMY", 1850000.0, "CONFIRMED");
        Ticket t2 = new Ticket(b1, f1, "Lê Thị Mai", "079192654321", "ADULT", "14B", "ECONOMY", 1850000.0, "CONFIRMED");
        ticketRepository.save(t1);
        ticketRepository.save(t2);

        Booking b2 = new Booking("VJ442190", null, "Trần Thị Bích", "bich.tran@hotmail.com", "0933221100",
                1250000.0, "PAID", "MOMO", "Khách đặt vé trực tuyến.");
        bookingRepository.save(b2);

        Ticket t3 = new Ticket(b2, f2, "Trần Thị Bích", "001099887766", "ADULT", "21C", "ECONOMY", 1250000.0, "CONFIRMED");
        ticketRepository.save(t3);

        Booking b3 = new Booking("QH772105", null, "Phạm Hoàng Nam", "hoangnam.p@gmail.com", "0918776655",
                1420000.0, "PENDING", "CREDIT_CARD", "Chờ xác nhận thanh toán ngân hàng.");
        bookingRepository.save(b3);

        Ticket t4 = new Ticket(b3, f3, "Phạm Hoàng Nam", "048085112233", "ADULT", "08D", "ECONOMY", 1420000.0, "CONFIRMED");
        ticketRepository.save(t4);

        // 7. Tạo Khuyến mãi
        Promotion p1 = new Promotion("BAYVIETNAM2026", "Chào Hè Rực Rỡ 2026", "Giảm ngay 15% cho tất cả các đường bay nội địa khi đặt vé khứ hồi.",
                15, 500000.0, LocalDate.now().minusDays(5), LocalDate.now().plusMonths(2), "ACTIVE",
                "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800");
        Promotion p2 = new Promotion("VIETNAMXANH", "Ưu Đãi Hạng Thương Gia", "Trải nghiệm phòng chờ Bông Sen và hạng thương gia với giá ưu đãi 10%.",
                10, 800000.0, LocalDate.now().minusDays(10), LocalDate.now().plusMonths(1), "ACTIVE",
                "https://images.unsplash.com/photo-1540339832862-474599807836?w=800");
        promotionRepository.save(p1);
        promotionRepository.save(p2);
    }

    private void seedOrUpgradeAirportCostsAndTaxConfigs() {
        // 1. Cập nhật chi phí từng sân bay chuẩn thực tế nếu sân bay đã tồn tại từ DB cũ
        List<Airport> airports = airportRepository.findAll();
        for (Airport ap : airports) {
            switch (ap.getCode()) {
                case "SGN", "HAN" -> {
                    ap.setAirportGroup("GROUP_A");
                    if (ap.getPassengerServiceFee() == null || ap.getPassengerServiceFee() == 0) ap.setPassengerServiceFee(100000.0);
                    if (ap.getSecurityScreeningFee() == null || ap.getSecurityScreeningFee() == 0) ap.setSecurityScreeningFee(20000.0);
                    if (ap.getInfrastructureFee() == null || ap.getInfrastructureFee() == 0) ap.setInfrastructureFee(50000.0);
                    if (ap.getGroundServiceFee() == null || ap.getGroundServiceFee() == 0) ap.setGroundServiceFee(35000.0);
                }
                case "DAD", "CXR", "PQC" -> {
                    ap.setAirportGroup("GROUP_A");
                    if (ap.getPassengerServiceFee() == null || ap.getPassengerServiceFee() == 0) ap.setPassengerServiceFee(100000.0);
                    if (ap.getSecurityScreeningFee() == null || ap.getSecurityScreeningFee() == 0) ap.setSecurityScreeningFee(20000.0);
                    if (ap.getInfrastructureFee() == null || ap.getInfrastructureFee() == 0 || ap.getInfrastructureFee() == 50000.0) ap.setInfrastructureFee(40000.0);
                    if (ap.getGroundServiceFee() == null || ap.getGroundServiceFee() == 0) ap.setGroundServiceFee(30000.0);
                }
                case "VCA", "HPH" -> {
                    ap.setAirportGroup("GROUP_B");
                    ap.setPassengerServiceFee(80000.0);
                    ap.setSecurityScreeningFee(20000.0);
                    ap.setInfrastructureFee(30000.0);
                    ap.setGroundServiceFee(25000.0);
                }
                default -> {
                    ap.setAirportGroup("GROUP_C");
                    ap.setPassengerServiceFee(60000.0);
                    ap.setSecurityScreeningFee(15000.0);
                    ap.setInfrastructureFee(25000.0);
                    ap.setGroundServiceFee(20000.0);
                }
            }
            airportRepository.save(ap);
        }

        if (airportRepository.findByCode("VII").isEmpty()) {
            airportRepository.save(new Airport("VII", "Sân bay Quốc tế Vinh", "Nghệ An", "Việt Nam",
                    "GROUP_C", 60000.0, 15000.0, 25000.0, 20000.0, "ACTIVE"));
        }

        // 2. Khởi tạo bảng cấu hình Giá Thuế & Phụ phí (TaxFeeConfig) nếu chưa có
        if (taxFeeConfigRepository.count() == 0) {
            System.out.println(">>> Đang khởi tạo cấu hình Giá Thuế, Phụ Phí & Chi Phí Sân Bay...");
            Airport sgn = airportRepository.findByCode("SGN").orElse(null);
            Airport han = airportRepository.findByCode("HAN").orElse(null);
            Airline vna = airlineRepository.findByCode("VN").orElse(null);
            Airline vja = airlineRepository.findByCode("VJ").orElse(null);
            Airline bba = airlineRepository.findByCode("QH").orElse(null);
            Airline vta = airlineRepository.findByCode("VU").orElse(null);

            taxFeeConfigRepository.save(new TaxFeeConfig(
                    "VAT_DOMESTIC", "Thuế Giá Trị Gia Tăng Hàng Không (VAT)", "TAX",
                    "PERCENTAGE", 8.0, "BOTH", 0.0, null, null, true, "ACTIVE",
                    "Thuế GTGT 8% theo chính sách kích cầu hàng không áp dụng trên giá vé cơ bản và phụ thu hãng."
            ));

            taxFeeConfigRepository.save(new TaxFeeConfig(
                    "FUEL_SURCHARGE", "Phụ Phí Nhiên Liệu Bay Nội Địa (YQ)", "FUEL_SURCHARGE",
                    "FIXED_AMOUNT", 150000.0, "BOTH", 25.0, null, null, true, "ACTIVE",
                    "Phụ phí bình ổn nhiên liệu phản lực Jet A-1 áp dụng cho mọi chặng bay."
            ));

            taxFeeConfigRepository.save(new TaxFeeConfig(
                    "ADMIN_FEE_VNA", "Phụ Thu Quản Trị Hệ Thống Vietnam Airlines", "SYSTEM_SURCHARGE",
                    "FIXED_AMOUNT", 250000.0, "BOTH", 0.0, null, vna, true, "ACTIVE",
                    "Phí quản trị hệ thống đặt giữ chỗ GDS và dịch vụ mặt đất tiêu chuẩn 4 sao của Vietnam Airlines."
            ));

            taxFeeConfigRepository.save(new TaxFeeConfig(
                    "ADMIN_FEE_VJA", "Phụ Thu Quản Trị Hệ Thống Vietjet Air", "SYSTEM_SURCHARGE",
                    "FIXED_AMOUNT", 210000.0, "BOTH", 0.0, null, vja, true, "ACTIVE",
                    "Phí quản trị hệ thống và tiện ích xuất vé của Vietjet Air."
            ));

            taxFeeConfigRepository.save(new TaxFeeConfig(
                    "ADMIN_FEE_BBA", "Phụ Thu Quản Trị Hệ Thống Bamboo Airways", "SYSTEM_SURCHARGE",
                    "FIXED_AMOUNT", 230000.0, "BOTH", 0.0, null, bba, true, "ACTIVE",
                    "Phí quản trị hệ thống đặt chỗ của Bamboo Airways."
            ));

            taxFeeConfigRepository.save(new TaxFeeConfig(
                    "ADMIN_FEE_VTA", "Phụ Thu Quản Trị Hệ Thống Vietravel Airlines", "SYSTEM_SURCHARGE",
                    "FIXED_AMOUNT", 190000.0, "BOTH", 0.0, null, vta, true, "ACTIVE",
                    "Phí quản trị hệ thống của Vietravel Airlines."
            ));

            if (sgn != null) {
                taxFeeConfigRepository.save(new TaxFeeConfig(
                        "SGN_PEAK_SLOT", "Phụ Phí Điều Phối Khung Giờ Cao Điểm Tân Sơn Nhất (SGN)", "AIRPORT_FEE",
                        "FIXED_AMOUNT", 30000.0, "BOTH", 50.0, sgn, null, true, "ACTIVE",
                        "Phí điều phối slot bay và khai thác đường băng cao điểm tại Cảng HKQT Tân Sơn Nhất."
                ));
            }

            if (han != null) {
                taxFeeConfigRepository.save(new TaxFeeConfig(
                        "HAN_TERMINAL_FEE", "Phí Khai Thác Nhà Ga Hành Khách Nội Bài (HAN)", "AIRPORT_FEE",
                        "FIXED_AMOUNT", 25000.0, "BOTH", 50.0, han, null, true, "ACTIVE",
                        "Phí vận hành cầu ống lồng và hệ thống băng chuyền hành lý tự động tại Cảng HKQT Nội Bài."
                ));
            }

            taxFeeConfigRepository.save(new TaxFeeConfig(
                    "BAGGAGE_20KG", "Gói Hành Lý Ký Gửi Tiêu Chuẩn 20kg", "ANCILLARY_FEE",
                    "FIXED_AMOUNT", 220000.0, "BOTH", 0.0, null, null, false, "ACTIVE",
                    "Dịch vụ mua thêm hành lý ký gửi 20kg (tùy chọn không bắt buộc trong giá vé cơ bản)."
            ));
        }

        // 3. Đồng bộ lại giá thuế & chi phí sân bay cho toàn bộ các chuyến bay và đơn đặt vé mẫu
        taxFeeService.recalculateAllFlightsPricing();
        syncBookingsWithTaxBreakdown();
    }

    private void syncBookingsWithTaxBreakdown() {
        List<Booking> bookings = bookingRepository.findAll();
        for (Booking booking : bookings) {
            List<Ticket> tickets = ticketRepository.findByBookingId(booking.getId());
            double subTotal = 0.0;
            double airportFees = 0.0;
            double taxAndSurcharges = 0.0;
            double grandTotal = 0.0;

            for (Ticket ticket : tickets) {
                FareBreakdownDTO bd = taxFeeService.calculateFlightFare(
                        ticket.getFlight(), ticket.getSeatClass(), ticket.getPassengerType()
                );
                ticket.setBaseFare(bd.getSeatAdjustedBaseFare());
                ticket.setAirportFee(bd.getTotalAirportFees());
                ticket.setSurcharge(bd.getTotalSurcharges());
                ticket.setTaxAmount(bd.getTotalTaxAmount());
                ticket.setPrice(bd.getTotalFinalPrice());
                ticketRepository.save(ticket);

                subTotal += bd.getSeatAdjustedBaseFare();
                airportFees += bd.getTotalAirportFees();
                taxAndSurcharges += (bd.getTotalSurcharges() + bd.getTotalTaxAmount());
                grandTotal += bd.getTotalFinalPrice();
            }

            if (!tickets.isEmpty()) {
                booking.setSubTotalAmount(subTotal);
                booking.setTotalAirportFees(airportFees);
                booking.setTotalTaxAndSurcharges(taxAndSurcharges);
                booking.setTotalAmount(grandTotal);
                bookingRepository.save(booking);
            }
        }
    }

    private void initSeatClasses(Flight flight, int ecoSeats, int busSeats, double ecoPrice, double busPrice) {
        FlightSeatClass eco = new FlightSeatClass(flight, "ECONOMY", ecoPrice, ecoSeats, ecoSeats - 2);
        FlightSeatClass bus = new FlightSeatClass(flight, "BUSINESS", busPrice, busSeats, busSeats);
        seatClassRepository.save(eco);
        seatClassRepository.save(bus);
    }
}
