# Phân tích thiếu sót nghiệp vụ — Admin Sàn (`/admin`) & Admin Hãng (`/airline`)

> Tài liệu tổng hợp các điểm thiếu sót về nghiệp vụ của hai cổng quản trị **Sàn bán vé (`/admin`)** và **Hãng bay (`/airline`)** theo góc nhìn hệ thống thực tế (OTA & Aviation PSS/OCC/DCS), kèm phân tích bài toán CRUD chuyến bay của hãng.

---

## I. Lỗ hổng ở tầng Kiến trúc Nghiệp vụ liên thông (Sàn ↔ Hãng)

1. **Đặt sai "Nguồn sự thật" (Single Source of Truth) cho Tồn kho ghế**
   - Hiện tại `flight-service` (Sàn) đang tự sinh 60 ghế và cho Admin Sàn bấm đổi trạng thái ghế tự do.
   - Thực tế, **Hãng bay (PSS)** mới là nơi sở hữu sơ đồ ghế (mỗi loại tàu bay A320/A321/A330 có cấu hình khác nhau) và kiểm soát tồn kho để chống **bán quá chỗ (overbooking)** khi bán qua nhiều kênh/đại lý. Sàn chỉ nên giữ chỗ/đặt chỗ thông qua API của Hãng hoặc nhận hạn mức ghế (allocation).
2. **Thiếu mô hình Đa hãng bay (Multi-Airline)**
   - Một sàn bán vé thực tế phải quản lý danh mục đối tác hãng bay (`Airlines`), hợp đồng hoa hồng riêng từng hãng, và bật/tắt kết nối từng hãng. Hiện tại cả hệ thống đang gắn cứng cho 1 hãng duy nhất (`Vi Vu Air`).
3. **Thiếu hoàn toàn nghiệp vụ Đối soát & Quyết toán tài chính (Settlement & Reconciliation)**
   - Khách trả tiền cho Sàn, nhưng Hãng là bên cung cấp dịch vụ bay. Hệ thống chưa có sổ cái đối soát: *Tổng thu khách → Trừ phí dịch vụ/hoa hồng Sàn → Công nợ phải trả Hãng*, và luồng **đối soát hoàn tiền** khi Hãng hủy chuyến.

---

## II. Thiếu sót nghiệp vụ ở Admin Sàn (`/admin` — OTA Backoffice)

### 1. Quản lý Đơn đặt vé (`BookingsPage`) còn quá mỏng
- **Thiếu vòng đời trạng thái đầy đủ:** Bộ lọc mới có `CONFIRMED`, `CANCELLED`, `CANCELLED_BY_AIRLINE`; chưa hiển thị và quản lý được các đơn `PENDING_PAYMENT` (đang giữ chỗ 10 phút), `EXPIRED` (hết hạn thanh toán), `REFUND_PENDING` / `REFUNDED`, `EXCHANGED` (đã đổi vé).
- **Thiếu công cụ xử lý sau bán (After-sales / CSKH):** Chưa có trang chi tiết đơn (lịch sử thanh toán, tách thuế/phí, mã giao dịch), chưa hỗ trợ CSKH **đổi chuyến/đổi ngày hộ khách**, **sửa tên/CCCD hành khách** (có tính phí), **mua thêm hành lý/suất ăn**, hay **gửi lại vé điện tử/hóa đơn VAT**.
- **Luồng hủy & hoàn tiền thiếu kiểm soát:** Nút "Hủy vé" hiện chỉ hỏi confirm rồi hủy thẳng — thiếu chọn **lý do hủy**, xem trước **phí phạt hủy / số tiền hoàn theo điều kiện hạng vé**, và **quy trình duyệt hoàn tiền (Refund Approval)** thay vì tự đánh dấu đã hoàn.

### 2. Quản lý Giá, Phí, Thuế & Khuyến mãi
- **Biểu giá/phí phẳng (`PricingPolicy` đơn lẻ):** Chưa phân tách phí theo **nội địa / quốc tế**, **theo chặng bay**, **theo hãng**, hay **theo mùa cao điểm**; cũng chưa có **ngày hiệu lực & lịch sử cấu hình** (dễ sai lệch khi kiểm toán lại đơn cũ).
- **Thiếu hẳn module Khuyến mãi / Voucher:** Chưa có quản lý mã giảm giá (giảm theo % hoặc số tiền, giới hạn lượt dùng, thời gian hiệu lực, điều kiện chặng bay/hạng vé, phân bổ ngân sách trợ giá Sàn vs Hãng).

### 3. Sơ đồ ghế (`SeatsPage`) tiềm ẩn rủi ro hỏng dữ liệu
- Admin Sàn có thể click đổi trực tiếp ghế `BOOKED → AVAILABLE` mà **không kiểm tra ràng buộc với đơn đặt vé `CONFIRMED` đang giữ ghế đó** → rất dễ gây bán trùng 1 ghế cho 2 hành khách (double-booking).

### 4. Phân quyền nội bộ, Quản lý người dùng & Kiểm toán
- **Thiếu RBAC nội bộ Sàn:** Hiện chỉ có 1 vai trò `ADMIN` chung. Thực tế cần tách ít nhất: `SUPER_ADMIN`, `CSKH` (xử lý đơn), `KẾ TOÁN` (đối soát, duyệt hoàn tiền, xuất báo cáo), `MARKETING/PRICING` (giá sàn, voucher).
- **Thiếu Nhật ký thao tác (Audit Log) của Sàn:** Admin Hãng có Audit Log, nhưng Admin Sàn sửa phí/thuế, đổi giá bán, hủy vé khách, đổi trạng thái ghế lại **không lưu vết** (ai làm, khi nào, giá trị cũ → mới).
- **`UsersPage` chỉ xem được:** Thiếu khóa/mở khóa tài khoản gian lận, xem danh sách đơn hàng chi tiết của từng khách, phân hạng khách hàng thân thiết.
- **Báo cáo & Xuất dữ liệu:** Dashboard chưa lọc được theo khoảng ngày (`từ ngày – đến ngày`), thiếu biểu đồ xu hướng doanh thu/tỉ lệ chuyển đổi (giữ chỗ → thanh toán), và chưa có nút **xuất Excel/CSV** cho kế toán.

---

## III. Thiếu sót nghiệp vụ ở Admin Hãng (`/airline` — Airline PSS / OCC / DCS)

### 1. Đội tàu bay & Điều độ bay (Fleet & OCC)
- **Chưa quản lý Danh mục & Bảo dưỡng tàu bay:** 6 tàu bay (`VN-A601`..`VN-A606`) đang bị fix cứng. Thiếu CRUD tàu bay, cấu hình cabin theo tàu bay, và đặc biệt là **lịch bảo dưỡng (Maintenance / AOG — tàu bay nằm đất)** để chặn xếp lịch bay vào ngày bảo dưỡng.
- **Thiếu kiểm tra xung đột tàu bay & Hiệu ứng domino (Rotational Delay):** Khi hoãn chặng #1 của tàu bay `VN-A601` thêm 2 tiếng, hệ thống chưa kiểm tra **thời gian quay đầu tối thiểu (Minimum Turnaround Time ~35–45 phút)** và chưa cảnh báo/gợi ý dời giờ tự động cho chặng #2, #3 phía sau của cùng tàu bay đó.
- **Thiếu ràng buộc máy trạng thái cho Tiến trình bay (`OperationPhase`):** Hiện modal cho phép nhảy tùy ý (ví dụ từ `LANDED` nhảy ngược về `REFUELING`, hoặc chưa `BOARDING` đã `IN_FLIGHT`). Cần khóa thứ tự chuyển pha hợp lệ và ghi nhận mốc thời gian thực tế (`ATD` – giờ cất cánh thực, `ATA` – giờ hạ cánh thực).
- **Thiếu nghiệp vụ xử lý bất thường (IRROPS):** Khi hủy chuyến hoặc trễ sâu, hãng cần tính năng **đổi tàu bay thay thế (Aircraft Swap)**, **chuyển gộp khách sang chuyến kế tiếp (Re-accommodation)**, và chọn **mã nguyên nhân trễ chuẩn hàng không** (thời tiết, kỹ thuật, không lưu, quay đầu tàu bay) để phân tích OTP.
- **Thiếu quy tắc tự động đóng/mở quầy (Cut-off Time):** Tự động mở check-in trước 24h, đóng check-in online trước 60 phút, đóng quầy trước 40 phút, đóng cửa lên tàu trước 15 phút.

### 2. Quầy Check-in & Cửa lên tàu (DCS — `AirlineStaffCheckInPage`)
- **Hành lý ký gửi mới đếm "số kiện":** Chưa kiểm soát **cân nặng (kg)** so với hạn mức miễn cước theo hạng vé, chưa tính **phí hành lý quá cước tại quầy**, và chưa sinh **mã thẻ hành lý (Bag Tag)** gắn với hành khách.
- **Thiếu xử lý an ninh hàng không khi khách No-show (Baggage Offload):** Nếu hành khách đã check-in + gửi hành lý nhưng không ra cửa lên tàu (`BOARDED`), quy định an ninh hàng không bắt buộc phải **cảnh báo rút hành lý ký gửi ra khỏi hầm hàng** trước khi đóng cửa máy bay.
- **Thiếu đổi ghế / nâng hạng / hỗ trợ đặc biệt tại quầy:** Nhân viên quầy chưa đổi được số ghế cho khách (ví dụ xếp gia đình ngồi cạnh nhau), chưa ghi nhận dịch vụ đặc biệt (xe lăn `WCHR`, trẻ em đi một mình `UMNR`, phụ nữ mang thai).
- **Thiếu thao tác Chốt chuyến (Flight Close / Final Passenger Manifest):** Chưa có nút chốt danh sách hành khách thực bay (đếm tổng khách lên tàu / no-show / tổng kiện hành lý) và quét mã vạch/QR Boarding Pass ở cửa khởi hành.

### 3. Quản lý Nhân sự & Phân quyền Hãng (`AirlineUsersPage`)
- **Chỉ có Xóa cứng tài khoản:** Thiếu trạng thái **Khóa / Tạm ngưng (`LOCKED` / `INACTIVE`)** để nhân viên nghỉ việc không đăng nhập được nhưng vẫn giữ nguyên lịch sử Audit Log.
- **Thiếu phân quyền theo Trạm / Sân bay (Station Scope):** Một `CHECKIN_STAFF` làm việc tại sân bay SGN hiện có thể tra cứu và thao tác check-in cho chuyến bay khởi hành tại HAN.
- **Lỗi giao diện thực tế (`AirlineUsersPage`):**
  - Bảng nhân viên thiếu `overflow-x-auto` nên cột **Thao tác** (`Đổi mật khẩu`, `Xóa`) bị cắt ở mép phải.
  - Form `+ Thêm tài khoản` bị trình duyệt tự điền (autofill) email/mật khẩu cá nhân do chưa tắt `autoComplete`.

---

## IV. Chuyến bay của Hãng có cần CRUD không?

**Kết luận: CẦN `C - R - U`, nhưng TUYỆT ĐỐI KHÔNG LÀM `D` (Xóa cứng).**

Trong nghiệp vụ hàng không thực tế (PSS/OCC), quản lý chuyến bay **không dùng `DELETE`** mà dùng **`CANCELLED` (Hủy chuyến)** thay thế.

### 1. Tại sao không được Xóa cứng (`DELETE`)?
- **Gãy dữ liệu liên hệ thống:** Chuyến bay vừa tạo đã đồng bộ sang Sàn (`flight_db`), gắn với đơn đặt vé (`booking_db`), thanh toán/hoàn tiền, hồ sơ Check-in (`checkin_records`) và nhật ký thao tác (`audit_logs`). Xóa cứng sẽ làm mất lịch sử vé của khách và sai lệch đối soát doanh thu.
- **Yêu cầu pháp lý & kiểm toán:** Mọi chuyến bay (đã bay xong hay đã hủy) đều là chứng từ vận hành, phải giữ lại để tra cứu khiếu nại, hoàn tiền và báo cáo OTP.
- **Ngoại lệ duy nhất:** Chỉ được phép xóa cứng nếu có trạng thái **Nháp (`DRAFT`)** — chuyến mới lập kế hoạch nội bộ, **chưa công bố sang Sàn** và **chưa có ai đặt vé**.

### 2. Hiện trạng hệ thống
Hệ thống hiện tại (`AdminController` & `AirlineFlightsPage`) **đã thiết kế đúng chuẩn C–R–U + Cancel**:
- **Create:** Tạo chuyến mới (`POST /v1/admin/flights`) → tự đẩy sang Sàn qua RabbitMQ.
- **Read:** Xem, lọc theo ngày, tàu bay, chặng, trạng thái.
- **Update:** Sửa giờ/giá gốc/tàu bay/cổng (đã khóa không cho sửa chặng đi/đến khi edit), đổi trạng thái Hoãn/Khôi phục, cập nhật tiến trình khai thác.
- **Cancel (thay cho Delete):** Đổi sang `CANCELLED` → tự phát sự kiện sang Sàn hủy toàn bộ vé và hoàn 100% tiền.

### 3. Điểm nên nâng cấp cho C–R–U chuyến bay của Hãng
1. **Tạo lịch bay định kỳ (Batch/Recurring Create):** Tạo theo mẫu lịch bay (VD: `VV101 SGN→HAN 07:00`, lặp lại T2–CN từ ngày A đến ngày B) thay vì tạo lẻ từng ngày.
2. **Kiểm tra trùng lịch tàu bay khi Create/Update:** Chặn tạo hoặc sửa giờ nếu cùng 1 tàu bay (`VN-A601`) đang bay chặng khác trong khung giờ đó (hoặc chưa đủ 35–45 phút quay đầu).
3. ***(Tùy chọn)*** **Trạng thái Nháp (`DRAFT`) → Công bố (`PUBLISHED`):** Chỉ cho phép xóa cứng khi chuyến còn ở trạng thái `DRAFT` (chưa đồng bộ sang sàn).

---

## V. Đề xuất thứ tự ưu tiên nâng cấp

| Mức độ | Hạng mục nên bổ sung |
|---|---|
| **P0 (Nên làm ngay)** | 1. Thêm **Audit Log cho Admin Sàn** + chặn đổi ghế `BOOKED → AVAILABLE` khi đang có đơn `CONFIRMED`.<br>2. Bổ sung lọc trạng thái `PENDING_PAYMENT` / `EXPIRED` + lý do hủy & xem chi tiết đơn ở `/admin/bookings`.<br>3. Khóa thứ tự chuyển pha `OperationPhase` + cảnh báo **trùng giờ/quay đầu tàu bay** khi tạo/sửa/hoãn chuyến ở `/airline`.<br>4. Fix tràn bảng & autofill ở `AirlineUsersPage`. |
| **P1 (Rất ăn điểm bảo vệ)** | 1. **Cân nặng hành lý + No-show / cảnh báo rút hành lý + Chốt chuyến** ở Quầy Check-in hãng.<br>2. **Đối soát doanh thu Sàn – Hãng** (tổng thu, phí sàn giữ lại, tiền phải trả hãng, hoàn tiền) + xuất CSV.<br>3. **Voucher / Mã giảm giá** ở Admin Sàn và **Khóa tài khoản (Soft-disable)** ở cả 2 bên. |
| **P2 (Mở rộng thực tế)** | Đa hãng bay (Multi-airline), lịch bảo dưỡng tàu bay (AOG), quy trình duyệt hoàn tiền 2 bước, phân quyền theo sân bay (Station), tạo lịch bay định kỳ theo mẫu. |
