# Bộ dữ liệu mẫu theo kịch bản

Theo góp ý buổi báo cáo 2: dữ liệu do nhóm tự thiết kế để chứng minh nghiệp vụ, **không phụ thuộc bên thứ ba** (Google Flights / SerpApi), demo lặp lại được và không hết hạn.

## Nguồn dữ liệu (cập nhật 06/12/2026)
Lịch bay và các chuyến kịch bản **do `airline-api` (API giả của hãng bay, cổng 8084) cung cấp**; flight-service kéo về `flight_db` lúc khởi động và mỗi 15 phút (xem `docs/huong-dan-airline-api-gia.md`). Phần **trạng thái ghế** dựng sẵn (VV901 còn 1 ghế, VV905 hết ghế thương gia) do flight-service áp (`ScenarioSeatRules`) vì ghế là tồn kho của hệ thống bán vé. Nếu airline-api không dùng được và `flight_db` còn trống, flight-service dùng **dữ liệu mẫu dự phòng** (`SampleFlightDataProvider`) có cùng số hiệu và khung giờ. Cột `flights.source`: `AIRLINE_API` (từ hãng) hoặc `SCENARIO` (mẫu dự phòng / dữ liệu cũ).

## Nguyên tắc
- Mọi ngày giờ tính theo **"hôm nay + n"** (không ghi cứng ngày, nên không bao giờ bị "ngày đã qua").
- Dữ liệu chuyến do `airline-api` sinh **tất định** (cùng chuyến và ngày luôn cùng giờ và giá; giá chỉ lệch -10%..+10% theo hạt giống cố định). File SQL `database/02_flight_db.sql` chỉ tạo bảng và 4 sân bay.
- Khởi động lại nhiều lần **không tạo trùng**: lịch bay thường chỉ thêm ngày còn thiếu; chuyến kịch bản chỉ tạo một lần mỗi ngày nên ghế đã có người đặt không bị ghi đè.
- Giá của chuyến thường và chuyến kịch bản lấy từ airline-api nên dao động nhẹ theo ngày (số trong bảng dưới là giá gốc).
- Chuyến bay chỉ hiện khi **chưa cất cánh**.

## 1. Sân bay
| Mã | Tên | Thành phố |
|---|---|---|
| SGN | Sân bay Tân Sơn Nhất | TP. Hồ Chí Minh |
| HAN | Sân bay Nội Bài | Hà Nội |
| DAD | Sân bay Đà Nẵng | Đà Nẵng |
| PQC | Sân bay Phú Quốc | Phú Quốc |

## 2. Sơ đồ ghế (mọi chuyến)
60 ghế: 10 hàng x 6 cột (A–F).
- Hàng 1–2 (12 ghế): **BUSINESS**, dành cho vé hạng *Thương gia*.
- Hàng 3–10 (48 ghế): **ECONOMY**, dành cho vé hạng *Cao cấp*, *Tiện ích*, *Tiết kiệm*.
- Quy tắc: hạng vé phải khớp hạng ghế (booking-service kiểm tra, giao diện chỉ cho chọn ghế đúng khu).

## 3. Lịch bay thường (luồng đặt vé bình thường)
Từ **hôm nay** đến **hôm nay + 13** (cửa sổ kéo mặc định 14 ngày), mỗi chiều 3 chuyến/ngày lúc 06:15, 10:30, 15:45 (giá chuyến 10:30 x1,25, chuyến 15:45 x1,1, rồi lệch -10%..+10% theo ngày).

| Chiều bay | Số hiệu | Giá cơ bản (06:15) | Thời gian bay |
|---|---|---|---|
| SGN → HAN | VV101, VV102, VV103 | 1.290.000đ | 2g10 |
| HAN → SGN | VV104 – VV106 | 1.290.000đ | 2g10 |
| SGN → DAD | VV107 – VV109 | 990.000đ | 1g25 |
| DAD → SGN | VV110 – VV112 | 990.000đ | 1g25 |
| HAN → DAD | VV113 – VV115 | 890.000đ | 1g20 |
| DAD → HAN | VV116 – VV118 | 890.000đ | 1g20 |
| SGN → PQC | VV119 – VV121 | 790.000đ | 1g00 |
| PQC → SGN | VV122 – VV124 | 790.000đ | 1g00 |

Tổng: 8 chiều x 3 chuyến x 14 ngày = 336 chuyến.

## 4. Chuyến kịch bản (tuyến SGN → HAN)
Ngày mặc định của ô tìm chuyến trên trang chủ là **hôm nay + 3**, nên chỉ cần bấm "Tìm chuyến bay" là thấy VV901, VV903, VV904, VV905 cùng lịch bay thường. VV902 nằm ở ngày **hôm nay**.

| Số hiệu | Ngày giờ | Dữ liệu dựng sẵn | Kịch bản dùng | Kết quả mong đợi |
|---|---|---|---|---|
| **VV901** | hôm nay + 3, 08:00 | Chỉ còn **1 ghế trống: 10F** (hạng phổ thông); 59 ghế còn lại đã có khách | **Tranh chấp ghế**: hai tài khoản cùng chọn 10F | Người giữ trước được ghế; người sau nhận **409** "Ghế 10F đang được người khác giữ". Ô *Thương gia* hiện "Hết chỗ". Sau khi đặt xong, cả chuyến hết ghế. |
| **VV902** | hôm nay, khoảng **2 giờ sau** lúc chạy flight-service | Chuyến bình thường, 60 ghế trống. Mỗi lần khởi động lại, nếu chưa ai đặt thì dời giờ về "bây giờ + 2 giờ" | **Không cho hủy sát giờ bay** (quy tắc hủy vé, xem ghi chú) | Đặt vé được; yêu cầu hủy vé bị từ chối vì quá sát giờ khởi hành. |
| **VV903** | hôm nay + 3, 12:00 | Trạng thái **DELAYED** | **Chuyến bị trễ** | Vẫn đặt được; giao diện hiện nhãn "Trễ giờ". |
| **VV904** | hôm nay + 3, 14:00 | Trạng thái **CANCELLED** | **Chuyến bị hủy** | Mọi ô giá hiện "Đã hủy", không chọn được; gọi API đặt vé trả **400** "Chuyến bay đã bị hủy, không thể đặt vé!". |
| **VV905** | hôm nay + 3, 19:30 | **Hết ghế thương gia** (hàng 1–2 đã kín), hạng phổ thông còn 48 ghế | **Chọn hạng vé** | Ô *Thương gia* hiện "Hết chỗ", các hạng khác đặt được. Gửi vé Thương gia với ghế phổ thông trả **400** "Ghế 5A không thuộc hạng thương gia của vé đã chọn!"; chọn ghế thương gia đã kín trả **400** "Ghế 1A đã có người đặt!". |

> **Ghi chú VV902:** hiện booking-service chỉ chặn hủy khi chuyến **đã cất cánh**. Quy tắc "không cho hủy trong vòng 3 giờ trước giờ bay" sẽ làm ở phần xử lý hủy vé (ý 3 góp ý). Khi đó VV902 là dữ liệu để chứng minh.

> **Ghi chú ghế "đã có khách":** ghế BOOKED của VV901 và VV905 là dữ liệu dựng sẵn ở flight-service, đại diện cho vé của khách khác; không có bản ghi tương ứng trong `booking_db`.

## 5. Tài khoản mẫu
| Email | Mật khẩu | Vai trò |
|---|---|---|
| admin@flight.com | admin123 | ADMIN (trang quản trị) |

Kịch bản tranh chấp ghế cần **hai tài khoản USER**: đăng ký ở modal "Đăng nhập → Đăng ký" (hoặc `POST /api/users/register`), mở hai trình duyệt / hai cửa sổ ẩn danh.

## 6. Nguồn dữ liệu và SerpApi
- **Dữ liệu chính** của luồng tìm chuyến và đặt vé là dữ liệu kịch bản ở trên, **không còn phụ thuộc SerpApi**. Code đồng bộ chuyến thật từ Google Flights đã được gỡ hoàn toàn (kể cả bảng `flight_sync_logs`, nút "Đồng bộ" ở trang admin và nhãn nguồn dữ liệu).
- SerpApi chỉ còn là **tính năng mở rộng "so sánh giá thị trường"**, chỉ đọc, tắt mặc định, tách khỏi luồng đặt vé: xem `docs/mo-rong-so-sanh-gia-serpapi.md`.
- Hướng tự viết API giả làm nguồn dữ liệu chính trong tương lai: xem `docs/huong-dan-airline-api-gia.md`.

## 7. Làm mới dữ liệu cho buổi demo
Muốn dựng lại toàn bộ (ví dụ sau khi đã đặt thử nhiều vé), khi **chưa có vé thật cần giữ**:
```bash
docker exec nhom6-mysql mysql -uroot -proot -e "DELETE FROM booking_db.passengers; DELETE FROM booking_db.bookings; DELETE FROM user_db.notifications; DELETE FROM flight_db.seats; DELETE FROM flight_db.flights; DELETE FROM flight_db.flight_sync_logs;"
docker exec nhom6-redis redis-cli flushdb
```
rồi khởi động lại flight-service (mất khoảng 1 phút để sinh 341 chuyến).
