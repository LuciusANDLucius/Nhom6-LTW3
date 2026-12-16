# Kế hoạch chi tiết nâng cấp toàn bộ nghiệp vụ Admin Sàn (`/admin`) & Admin Hãng (`/airline`)

> Mục tiêu: Khắc phục **100% các thiếu sót nghiệp vụ** đã phân tích trong [phan-tich-thieu-sot-nghiep-vu-admin.md](phan-tich-thieu-sot-nghiep-vu-admin.md), đưa hai trang quản trị sát chuẩn thực tế **OTA Backoffice** và **Airline PSS / OCC / DCS**.

---

## Tổng quan 5 giai đoạn triển khai

| Giai đoạn | Trọng tâm | Services / Modules tác động |
|---|---|---|
| **Giai đoạn 1** | Fix lỗi UI, Khóa mềm tài khoản, Bảo vệ sơ đồ ghế, Audit Log Sàn | `user-service`, `flight-service`, `airline-api`, `api-gateway`, `frontend` |
| **Giai đoạn 2** | Admin Hãng — Đội tàu bay, Bảo dưỡng, Điều độ bay (OCC), Lịch định kỳ & `DRAFT` | `airline-api`, `flight-service`, `frontend/pages/airline` |
| **Giai đoạn 3** | Admin Hãng — Quầy Check-in & Cửa lên tàu (DCS thực tế) | `airline-api`, `frontend/pages/airline` |
| **Giai đoạn 4** | Admin Sàn — Đơn đặt vé/CSKH, Duyệt hoàn tiền, Voucher, Lịch sử giá, RBAC Sàn | `booking-service`, `flight-service`, `user-service`, `api-gateway`, `frontend/pages/admin` |
| **Giai đoạn 5** | Liên thông Sàn ↔ Hãng — Tồn kho ghế chuẩn Hãng, Đối soát tài chính & CSV, Đa hãng bay | `airline-api`, `flight-service`, `booking-service`, `frontend` |

---

## Giai đoạn 1: Fix lỗi thực tế, Khóa mềm tài khoản, Bảo vệ ghế & Audit Log Sàn

### 1.1. Fix lỗi UI `AirlineUsersPage`
- **Frontend (`frontend/src/pages/airline/AirlineUsersPage.jsx`):**
  - Bọc `<table>` trong `<div className="overflow-x-auto">` để không bị cắt cột **Thao tác**.
  - Thêm `autoComplete="off"` cho form và `autoComplete="new-password"` cho input mật khẩu để chặn trình duyệt tự điền.

### 1.2. Khóa / Mở khóa tài khoản (Soft-disable) ở cả 2 cổng
- **Hãng bay (`airline-api`):**
  - Thêm cột `status` (`ACTIVE` | `LOCKED`, mặc định `ACTIVE`) vào entity `AirlineUser` và `database/05_airline_db.sql`.
  - Chặn đăng nhập tại `AuthController.login()` nếu tài khoản đang `LOCKED`.
  - Thêm API `PATCH /v1/admin/users/{id}/status` (chỉ `AIRLINE_ADMIN`, không cho tự khóa chính mình hoặc khóa `AIRLINE_ADMIN` cuối cùng, ghi Audit Log `LOCK_USER` / `UNLOCK_USER`).
  - Cập nhật `AirlineUsersPage.jsx`: hiển thị badge trạng thái + nút **Khóa / Mở khóa** (ưu tiên khóa thay vì xóa cứng).
- **Sàn bán vé (`user-service`):**
  - Thêm cột `status` (`ACTIVE` | `LOCKED`) vào entity `User` và `database/01_user_db.sql`.
  - Chặn đăng nhập tại `UserService.login()` nếu `LOCKED`.
  - Thêm API `PATCH /api/users/{id}/status` (chỉ `ADMIN`, không cho tự khóa chính mình).
  - Cập nhật `UsersPage.jsx`: thêm nút **Khóa / Mở khóa** + nút **Xem lịch sử đơn** (mở drawer/modal danh sách booking của user đó).

### 1.3. Bảo vệ Sơ đồ ghế Sàn chống bán trùng
- **Backend (`flight-service`):**
  - Trước khi đổi trạng thái ghế từ `BOOKED` sang `AVAILABLE` hoặc `HELD` tại `PATCH /api/flights/seats/{seatId}/status`, kiểm tra xem ghế có đang gắn với booking `CONFIRMED` hay không (hoặc gắn cờ `bookingId` trên `Seat` khi chốt ghế). Nếu có → trả `409 Conflict` yêu cầu hủy/đổi từ đơn đặt vé.
- **Frontend (`SeatsPage.js`):**
  - Hiển thị biểu tượng ổ khóa với ghế đang gắn đơn `CONFIRMED` và hiện thông báo hướng dẫn rõ ràng khi bấm vào.

### 1.4. Nhật ký thao tác (Audit Log) cho Admin Sàn
- **Backend (`flight-service` hoặc `user-service` + `api-gateway`):**
  - Tạo bảng `platform_audit_logs` (`id`, `actor_email`, `actor_role`, `action`, `target`, `detail`, `created_at`).
  - Ghi vết tự động mọi thao tác quản trị Sàn: `UPDATE_PRICING_POLICY`, `SET_FLIGHT_PRICE`, `SYNC_FLIGHTS`, `UPDATE_SEAT`, `AIRPORT_CRUD`, `CANCEL_BOOKING`, `APPROVE_REFUND`, `LOCK_USER`, `VOUCHER_CRUD`.
  - Expose API `GET /api/admin/audit` (chỉ admin Sàn).
- **Frontend (`frontend/src/pages/admin/AdminAuditPage.jsx` + `AdminApp.jsx`):**
  - Thêm tab **Nhật ký thao tác** vào sidebar `/admin` với bộ lọc hành động và tìm kiếm.

---

## Giai đoạn 2: Admin Hãng — Đội tàu bay, Bảo dưỡng & Điều độ bay (OCC)

### 2.1. CRUD Đội tàu bay & Cấu hình cabin (`airline-api`)
- Tạo bảng `aircraft` (`code`, `aircraft_type`, `home_base`, `business_seats`, `economy_seats`, `status` [`ACTIVE` | `MAINTENANCE` | `AOG`], `created_at`) thay cho danh sách hardcode `VN-A601..VN-A606`.
- Seed mặc định 6 tàu bay hiện tại nếu bảng trống.
- API (chỉ `AIRLINE_ADMIN`): `GET/POST/PUT/PATCH /v1/admin/aircraft` (tạo tàu bay, sửa cấu hình ghế, đổi trạng thái `ACTIVE` / `MAINTENANCE` / `AOG`).
- Frontend: thêm khu vực quản lý tàu bay trong `AirlineFleetPage.jsx`.

### 2.2. Lịch bảo dưỡng tàu bay (`aircraft_maintenance`)
- Tạo bảng `aircraft_maintenance` (`id`, `aircraft_code`, `start_time`, `end_time`, `maintenance_type` [`A_CHECK` | `C_CHECK` | `AOG_REPAIR`], `note`).
- API: `GET/POST/DELETE /v1/admin/aircraft/{code}/maintenance`.
- Khi tạo/sửa chuyến bay trùng thời gian bảo dưỡng hoặc tàu bay đang `AOG` → chặn và báo lỗi rõ ràng.

### 2.3. Kiểm tra xung đột tàu bay & Hiệu ứng domino (Rotational Delay)
- Trong `FlightCatalogService`:
  - Khi **Create / Update / Delay** chuyến bay: kiểm tra các chuyến khác cùng `aircraftCode` trong ngày; đảm bảo khoảng cách giữa giờ hạ cánh chặng trước và giờ cất cánh chặng sau ≥ **35 phút** (Minimum Turnaround Time).
  - Nếu **Create/Update** vi phạm → chặn (`400 Bad Request`) kèm số hiệu chuyến bị xung đột.
  - Nếu **Delay** làm ảnh hưởng chặng sau → trả kèm danh sách `affectedLegs` trong response để UI cảnh báo nhân viên OCC (kèm tùy chọn dời giờ dây chuyền).

### 2.4. Tạo lịch bay định kỳ theo mẫu (Batch Create) & Trạng thái Nháp (`DRAFT`)
- Thêm trạng thái xuất bản `publishStatus` (`DRAFT` | `PUBLISHED`, mặc định `PUBLISHED` cho chuyến cũ) vào `FlightRecord`.
- Cho phép tạo chuyến ở trạng thái `DRAFT` (không phát sự kiện sang Sàn), có nút **Công bố (`POST /v1/admin/flights/{flightNumber}/publish`)** để đẩy sang Sàn, và **chỉ cho phép Xóa cứng (`DELETE /v1/admin/flights/{flightNumber}`)** khi chuyến đang là `DRAFT`.
- Thêm API `POST /v1/admin/flights/batch` + form trong `AirlineFlightsPage.jsx`: tạo hàng loạt theo mẫu (số hiệu, chặng, tàu bay, giờ đi/đến, giá gốc, khoảng ngày từ A → B, chọn thứ T2–CN), tự bỏ qua ngày trùng lịch bảo dưỡng/xung đột tàu bay và trả báo cáo kết quả.

### 2.5. Máy trạng thái Tiến trình bay (`OperationPhase`), Giờ thực tế & IRROPS
- Khóa thứ tự chuyển pha hợp lệ: `SCHEDULED → REFUELING → BOARDING → PREPARING_TAKEOFF → DEPARTING → IN_FLIGHT → LANDED` (không cho quay ngược hoặc nhảy cóc bất hợp lý).
- Thêm cột `actual_departure_time` (`ATD`), `actual_arrival_time` (`ATA`), `delay_code` (`WEATHER` | `TECHNICAL` | `ATC` | `ROTATIONAL` | `OPERATIONAL`) vào `FlightRecord`.
- Khi đổi sang `DEPARTING` tự ghi `ATD`, khi sang `LANDED` tự ghi `ATA`.
- Thêm thao tác **Đổi tàu bay thay thế (Aircraft Swap)** (`PATCH /v1/admin/flights/{flightNumber}/swap-aircraft`) có kiểm tra trùng lịch tàu bay mới.
- Áp dụng **Cut-off Time**: kiểm tra mốc thời gian mở/đóng check-in online (24h → 60 phút trước giờ bay) và đóng quầy (40 phút trước giờ bay).

### 2.6. Phân quyền nhân viên Hãng theo Trạm / Sân bay (`stationCode`)
- Thêm cột `station_code` (`ALL` | `SGN` | `HAN` | `DAD` | `PQC`) vào `AirlineUser`.
- `CHECKIN_STAFF` được gán trạm cụ thể (VD: `SGN`) chỉ được xem và thao tác check-in cho các chuyến bay khởi hành từ sân bay `SGN`.

---

## Giai đoạn 3: Admin Hãng — Quầy Check-in & Cửa lên tàu (DCS thực tế)

### 3.1. Hành lý ký gửi theo cân nặng, Quá cước & Thẻ hành lý (Bag Tag)
- Mở rộng `CheckInRecord`: `checked_baggage_weight_kg`, `baggage_allowance_kg` (mặc định theo hạng vé: `ECO` 0kg/7kg xách tay, `DELUXE` 20kg, `SKYBOSS` 30kg), `excess_baggage_fee`, `bag_tag_code`, `special_service_code` (`NONE` | `WCHR` | `UMNR` | `PREG`).
- Tại `AirlineStaffCheckInPage.jsx`: thay `window.prompt` bằng **Modal Check-in quầy** đầy đủ:
  - Nhập số kiện + tổng cân nặng (kg) → tự tính số kg quá cước & phí thu tại quầy.
  - Chọn dịch vụ đặc biệt (`WCHR` / `UMNR` / `PREG`) và xác nhận đã kiểm tra CCCD/Hộ chiếu.
  - Sinh mã **Bag Tag** (VD: `BG-VV101-001`) và hiển thị in kèm Boarding Pass.

### 3.2. Đổi ghế tại quầy & Quét mã Boarding Pass tại cửa lên tàu
- API `POST /v1/admin/checkins/{id}/change-seat`: cho phép nhân viên quầy đổi sang ghế trống khác trên cùng chuyến (đồng bộ về Sàn).
- Ô nhập/quét nhanh mã `boardingPassCode` trên `AirlineStaffCheckInPage.jsx` để xác nhận `BOARDED` trong 1 thao tác (Enter).

### 3.3. Chốt chuyến (Flight Close / Final Manifest) & Cảnh báo rút hành lý No-show
- Thêm bảng/trạng thái `flight_closed` trên `FlightRecord` + API `POST /v1/admin/checkins/close-flight?flightNumber=...&date=...`.
- Trước khi chốt chuyến, backend kiểm tra:
  - Danh sách hành khách **No-show** (`CHECKED_IN` nhưng chưa `BOARDED`).
  - Nếu có khách No-show **đã ký gửi hành lý (`checkedBaggageCount > 0`)** → trả cảnh báo an ninh đỏ **bắt buộc xác nhận đã rút hành lý khỏi hầm hàng (`Baggage Offload`)** trước khi cho phép chốt chuyến.
- Xuất bảng **Final Passenger Manifest** (tổng khách hiệu lực, đã lên tàu, no-show, tổng kiện & tổng kg hành lý) hỗ trợ in/CSV.

---

## Giai đoạn 4: Admin Sàn — Đơn đặt vé/CSKH, Duyệt hoàn tiền, Voucher, Lịch sử giá & RBAC Sàn

### 4.1. Hoàn thiện Quản lý Đơn đặt vé & Nghiệp vụ CSKH (`booking-service` + `BookingsPage.jsx`)
- Bổ sung đầy đủ bộ lọc trạng thái: `PENDING_PAYMENT`, `CONFIRMED`, `EXPIRED`, `CANCELLED`, `CANCELLED_BY_AIRLINE`, `EXCHANGED`, `REFUND_PENDING`, `REFUNDED`.
- Thêm **Modal Chi tiết đơn đặt vé**: tách rõ giá gốc hãng, markup sàn, phí dịch vụ, phí sân bay, phí quản trị, VAT, dịch vụ thêm, mã giảm giá, thông tin hành khách/ghế và lịch sử trạng thái.
- **Thao tác sau bán cho CSKH:**
  - **Sửa thông tin hành khách** (`PATCH /api/bookings/{id}/passengers/{passengerId}`): sửa tên/CCCD kèm ghi nhận phí đổi tên & Audit Log.
  - **Đổi chuyến hộ khách** ngay từ màn hình Admin (tái sử dụng API `/exchange-options` và `/exchange`).
  - **Gửi lại thông báo vé điện tử** (`POST /api/bookings/{id}/resend-ticket`).

### 4.2. Quy trình Hủy vé & Duyệt hoàn tiền 2 bước
- Thay `window.confirm` bằng **Modal Hủy đơn**: chọn/nhập lý do hủy, xem trước mức phạt & số tiền hoàn.
- Khi hủy đơn đã thanh toán → chuyển sang trạng thái `REFUND_PENDING` (kèm `refundAmount`, `cancelReason`).
- Thêm API `POST /api/bookings/{id}/approve-refund` (chỉ `ADMIN` / `FINANCE`): nhập mã giao dịch hoàn tiền (`refundTransactionRef`) → chuyển sang `REFUNDED` và gửi thông báo cho khách.

### 4.3. Chính sách giá theo tuyến/mùa & Lịch sử thay đổi giá (`flight-service`)
- Tạo bảng `pricing_policy_history` lưu bản chụp mỗi lần Admin Sàn thay đổi `PricingPolicy` (ai sửa, ngày hiệu lực, giá trị cũ → mới).
- Hỗ trợ cấu hình ghi đè biên độ/phí theo **tuyến bay (`routeCode` VD `SGN-HAN`)** hoặc **khung cao điểm**.

### 4.4. Module Khuyến mãi / Voucher (`/admin/vouchers`)
- Tạo bảng `vouchers` (`code`, `discount_type` [`PERCENT` | `FIXED`], `discount_value`, `max_discount`, `min_order_amount`, `usage_limit`, `used_count`, `valid_from`, `valid_to`, `route_filter`, `fare_class_filter`, `funded_by` [`PLATFORM` | `AIRLINE`], `active`).
- API CRUD `/api/vouchers` (Admin Sàn) và áp mã trong `/api/bookings/quote` + `/api/bookings`.
- Frontend: thêm tab **Khuyến mãi & Voucher** ở `/admin`.

### 4.5. Phân quyền RBAC nội bộ Admin Sàn
- Mở rộng vai trò trong `user-service` và `api-gateway` (`JwtAuthFilter`):
  - `ADMIN` (`SUPER_ADMIN`): toàn quyền.
  - `CSKH`: xem dashboard, xử lý đơn đặt vé, sửa khách/đổi vé/tạo yêu cầu hủy, xem khách hàng.
  - `FINANCE`: xem dashboard, duyệt hoàn tiền, đối soát tài chính & xuất CSV, xem audit log.
  - `MARKETING`: cấu hình giá sàn/phí/thuế, quản lý voucher.
- Cập nhật `AdminApp.jsx` ẩn/hiện tab và nút theo đúng vai trò.

---

## Giai đoạn 5: Kiến trúc liên thông Sàn ↔ Hãng — Tồn kho ghế chuẩn Hãng, Đối soát & Đa hãng bay

### 5.1. Đưa Tồn kho ghế về đúng nguồn sự thật (Hãng PSS → Sàn)
- `airline-api` quản lý bảng ghế/tồn kho theo từng chuyến dựa trên cấu hình cabin của tàu bay (`business_seats`, `economy_seats`).
- Cung cấp API nội bộ `POST /v1/internal/seats/reserve` và `POST /v1/internal/seats/release` (bảo vệ bằng `X-Internal-Key`).
- `flight-service` / `booking-service` gọi xác nhận giữ/chốt/nhả ghế với `airline-api` khi khách thanh toán hoặc hủy vé, đảm bảo đồng bộ 1 nguồn sự thật và chống overbooking.

### 5.2. Sổ cái Đối soát tài chính Sàn ↔ Hãng & Báo cáo Xuất CSV
- Tạo API đối soát `GET /api/bookings/settlement?from=YYYY-MM-DD&to=YYYY-MM-DD` (và lưu kỳ đối soát `settlement_periods`: `OPEN` / `SETTLED`):
  - Tổng thu khách hàng
  - Doanh thu Sàn giữ lại (`markup + platformServiceFee + adminFee - platformVoucherDiscount`)
  - Công nợ phải trả Hãng (`airlineBaseFare + airportFee - airlineVoucherDiscount`)
  - Tổng tiền hoàn khách (`REFUNDED`) & đối soát công nợ hoàn từ Hãng (`CANCELLED_BY_AIRLINE`)
- Nâng cấp `DashboardPage.js` (lọc từ ngày – đến ngày, biểu đồ doanh thu theo ngày, tỉ lệ chuyển đổi giữ chỗ → thanh toán) + thêm tab **Đối soát & Báo cáo** (`/admin/settlement`) có nút **Xuất CSV**.

### 5.3. Mở rộng Đa hãng bay (Multi-Airline)
- Tạo bảng `airlines` ở `flight-service` (`code`, `name`, `commission_rate`, `api_base_url`, `active`).
- Gắn `airlineCode` vào `Flight`, `Booking`, và báo cáo đối soát để tách doanh thu/công nợ theo từng hãng đối tác.
- Thêm màn hình quản lý **Đối tác hãng bay** ở `/admin`.

---

## Kiểm thử nghiệm thu End-to-End sau từng giai đoạn

1. **Test Giai đoạn 1:** Mở `/airline` tab Tài khoản không bị tràn nút/autofill; khóa user → đăng nhập bị chặn; bấm đổi ghế `BOOKED` có đơn `CONFIRMED` bị chặn; mọi thao tác Admin Sàn ghi đủ vào tab Nhật ký.
2. **Test Giai đoạn 2:** Tạo lịch bảo dưỡng tàu bay → tạo chuyến trùng ngày bị chặn; tạo lịch định kỳ 7 ngày ở trạng thái `DRAFT` → xóa được `DRAFT`, công bố `PUBLISHED` → Sàn nhận ngay; hoãn chặng #1 làm đè chặng #2 → hiện cảnh báo Rotational Delay; chuyển `OperationPhase` ngược bị chặn.
3. **Test Giai đoạn 3:** Quầy Hãng check-in nhập 25kg cho vé Eco → tính phí quá cước & sinh Bag Tag; đổi ghế tại quầy; 1 khách gửi hành lý nhưng không lên tàu → bấm Chốt chuyến bị chặn bởi cảnh báo rút hành lý No-show.
4. **Test Giai đoạn 4:** Tạo Voucher giảm 10% → khách đặt áp mã thành công; CSKH xem chi tiết đơn, sửa tên khách, tạo hủy đơn → `REFUND_PENDING` → Tài chính duyệt hoàn tiền → `REFUNDED`; kiểm tra phân quyền `CSKH` không sửa được biểu giá/duyệt hoàn tiền.
5. **Test Giai đoạn 5:** Đặt vé chốt ghế đồng bộ về Hãng; mở tab Đối soát lọc theo ngày, kiểm tra khớp công thức `Tổng thu = Sàn giữ lại + Phải trả Hãng`, xuất file CSV mở chuẩn UTF-8 trên Excel.
