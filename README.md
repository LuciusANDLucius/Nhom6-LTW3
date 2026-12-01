# ✈️ SKYBOOKING - HỆ THỐNG QUẢN TRỊ ĐẶT VÉ MÁY BAY (FLIGHT BOOKING CMS)

> **Môn học / Đồ án:** Xây dựng Ứng dụng Quản trị Nội dung (Web Admin SSR) & Backend API  
> **Giai đoạn hiện tại (Buổi 1 - 3):** Xây dựng trang Quản trị Nội dung (CMS) & Chuẩn bị **Kiểm tra 1** (Buổi 3).  
> **Công nghệ sử dụng:** Java Spring Boot, Spring MVC, Spring Data JPA, Thymeleaf, Bootstrap 5, H2 Database / MySQL.

---

## 🎯 1. LỘ TRÌNH MÔN HỌC & CÁC CỘT MỐC ĐÁNH GIÁ

| Giai đoạn | Nội dung thực hiện | Đánh giá / Cột mốc | Tình trạng |
| :--- | :--- | :--- | :---: |
| **Buổi 1 - 3** | **Xây dựng Trang Quản trị Nội dung (Admin Web SSR - Thymeleaf)** | **Kiểm tra 1 (Buổi 3)** | **ĐÃ HOÀN THÀNH** |
| **Buổi 4 - 6** | Xây dựng RESTful API Backend (JSON, JWT, Postman test) | **Kiểm tra 2 (Buổi 6)** | *Chuẩn bị triển khai* |
| **Buổi 7 - 9** | Xây dựng Ứng dụng Client / Mobile App (Đặt vé máy bay) | **Kiểm tra 3 (Buổi 9)** | *Chuẩn bị triển khai* |
| **Buổi 11** | Báo cáo, thuyết trình & bảo vệ đồ án tổng thể | **Báo cáo cuối kỳ** | *Đích đến cuối cùng* |

> ⚠️ **LƯU Ý QUAN TRỌNG TỪ GIẢNG VIÊN:**  
> Không dùng ReactJS, NextJS để tách riêng Frontend cho trang Admin. Trang Admin phải được render trực tiếp từ server (Server-Side Rendering - Thymeleaf) đồng bộ bên trong hệ thống Java Spring Boot.

---

## 🔐 2. TÀI KHOẢN ĐĂNG NHẬP KIỂM TRA (TEST 1)

Hệ thống đã tự động kích hoạt bộ dữ liệu mẫu (Seeder) khi ứng dụng khởi chạy lần đầu:

| Vai trò (Role) | Tên đăng nhập | Mật khẩu | Quyền hạn |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (ADMIN)** | `admin` *(hoặc `admin@flight.com`)* | `admin123` | Toàn quyền quản trị tất cả module CMS |
| **Nhân viên (STAFF)** | `staff` *(hoặc `staff@flight.com`)* | `staff123` | Điều hành chuyến bay, kiểm soát vé & khách |
| **Khách hàng (USER)** | `customer` | `123456` | Tài khoản mẫu cho giai đoạn App (Buổi 7-9) |

---

## 🚀 3. HƯỚNG DẪN KHỞI CHẠY HỆ THỐNG

### Cách 1: Chạy trực tiếp bằng Maven Wrapper (Khuyên dùng)
```bash
# Di chuyển vào thư mục dự án
cd "/home/lucius/Màn hình nền/backend"

# Khởi chạy ứng dụng
./mvnw spring-boot:run
```

- **URL Trang Quản trị (Admin CMS):** [http://localhost:8088/admin/login](http://localhost:8088/admin/login)
- **H2 Database Web Console:** [http://localhost:8088/h2-console/](http://localhost:8088/h2-console/)
  - *JDBC URL:* `jdbc:h2:file:./data/flightdb`
  - *User Name:* `sa`
  - *Password:* *(để trống)*

*(Cổng được cấu hình mặc định là `8088` trong `src/main/resources/application.properties` để tránh xung đột với các tiến trình chạy ngầm).*

---

## 📋 4. CÁC MODULE ĐÃ TRIỂN KHAI CHO KIỂM TRA 1 (BUỔI 1 - 3)

1. **Bảo mật & Phân quyền (Authentication / Interceptor):**
   - Đăng nhập/Đăng xuất giao diện hiện đại, bảo vệ toàn bộ route `/admin/**`.
   - Ngăn chặn người dùng trái phép hoặc khách vãng lai xâm nhập CMS.

2. **Bảng điều khiển (Dashboard Thống kê):**
   - Thẻ thống kê: Tổng doanh thu (VND), Tổng chuyến bay, Tổng đơn đặt vé, Khách hàng.
   - Biểu đồ doanh thu dạng đường (Chart.js).
   - Danh sách các chuyến bay sắp cất cánh và đơn đặt vé mới nhất.

3. **Quản lý Hãng hàng không (Airlines):**
   - Đầy đủ chức năng CRUD: Xem danh sách, Thêm mới, Chỉnh sửa, Xóa.
   - Dữ liệu mẫu: Vietnam Airlines (VN), Vietjet Air (VJ), Bamboo Airways (QH), Vietravel Airlines (VU).

4. **Quản lý Sân bay (Airports):**
   - CRUD thông tin sân bay, mã IATA (SGN, HAN, DAD, CXR, PQC, VCA, HPH, VII), vị trí địa lý.

5. **Quản lý Đội tàu bay (Airplanes):**
   - CRUD máy bay, số hiệu đăng ký (VN-A891, VN-A656...), dòng máy bay (Boeing 787, Airbus A321...), tổng số ghế.

6. **Quản lý Chuyến bay & Lịch trình (Flights):**
   - CRUD chuyến bay: chọn sân bay đi/đến, hãng bay, tàu bay, thời gian cất cánh/hạ cánh, giá vé cơ bản.
   - Chức năng **Đổi nhanh trạng thái chuyến bay**: Đúng giờ (Scheduled), Trễ chuyến (Delayed), Đang lên máy bay (Boarding), Đã hạ cánh (Arrived), Hủy chuyến (Cancelled).
   - Tự động sinh phân bổ hạng vé (Phổ thông - Economy & Thương gia - Business).

7. **Quản lý Đơn đặt vé & Hành khách (Bookings & Tickets):**
   - Danh sách đơn đặt vé kèm mã PNR chuẩn quốc tế.
   - Trang **Chi tiết đơn vé**: thông tin hành khách, số CCCD/hộ chiếu, số ghế (14A, 14B...), hạng vé.
   - Cập nhật trạng thái thanh toán (PAID, PENDING, CANCELLED, REFUNDED).

8. **Quản lý Người dùng & Phân quyền (Users):**
   - CRUD tài khoản, gán quyền (ADMIN, STAFF, USER), tính năng 1-click **Khóa / Mở khóa tài khoản**.

9. **Quản lý Khuyến mãi & Banner CMS (Promotions):**
   - CRUD mã giảm giá (Voucher), phần trăm chiết khấu, số tiền tối đa, hạn áp dụng, banner quảng cáo.

---

## 🏗️ 5. CẤU TRÚC THƯ MỤC DỰ ÁN

```
backend/
├── pom.xml
├── src/main/java/com/flight/booking/
│   ├── FlightBookingApplication.java
│   ├── config/              # WebMvcConfig, DataInitializer
│   ├── controller/          # 8 Admin Controller + Auth Controller
│   ├── dto/                 # DashboardDTO
│   ├── entity/              # 9 JPA Entities (User, Flight, Booking, Ticket, Airline...)
│   ├── interceptor/         # AdminAuthInterceptor
│   ├── repository/          # 9 Spring Data JPA Repositories
│   └── service/             # Service interfaces & ServiceImpl classes
└── src/main/resources/
    ├── application.properties        # Cấu hình H2 file persistence
    ├── application-mysql.properties  # Dự phòng nếu thầy cô yêu cầu nộp MySQL
    └── templates/admin/              # 16 giao diện Thymeleaf + fragments
```


---

## 💰 6. CẤU HÌNH GIÁ THUẾ & CHI PHÍ TỪNG SÂN BAY (`/admin/tax-fees`)

**Công thức giá vé trọn gói (All-in fare):**

```
Tổng = Giá vé gốc (× hệ số hạng ghế × tỷ lệ hành khách)
     + Phí sân bay ĐI   (PSC + Soi chiếu an ninh + Hạ tầng + Mặt đất)
     + Phí sân bay ĐẾN  (Hạ tầng + Mặt đất)
     + Phụ phí đặc thù từng sân bay (VD: SGN_PEAK_SLOT, HAN_TERMINAL_FEE)
     + Phụ phí nhiên liệu + Phụ thu quản trị của từng hãng
     + Thuế VAT 8% × (Giá vé gốc + Phụ phí nhiên liệu/hãng)
```

- **Hệ số:** Economy ×1.0, Business ×2.2 · Người lớn 100%, Trẻ em 75% (giảm 50% phí sân bay), Em bé 10% (miễn phí sân bay & phụ thu).
- **Ma trận chi phí sân bay:** sửa trực tiếp PSC/An ninh/Hạ tầng/Mặt đất từng sân bay, phân nhóm A/B/C.
- **Quy tắc thuế/phí:** tính theo % hoặc số tiền cố định; phạm vi toàn hệ thống / riêng 1 sân bay (chiều đi, đến hoặc cả hai) / riêng 1 hãng; bắt buộc hoặc tùy chọn; bật/tắt nhanh.
- **Tự động đồng bộ:** mọi thay đổi biểu phí sân bay hoặc quy tắc thuế đều tính lại giá toàn bộ chuyến bay và hạng ghế.
- **Công cụ mô phỏng:** chọn chặng, hãng, hạng ghế, đối tượng khách → xem bảng kê chi tiết từng khoản thu.
- **Bóc tách theo chuyến bay:** `/admin/flights/pricing/{id}` · **theo vé:** trang chi tiết đơn đặt vé.
