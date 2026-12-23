# Bộ dữ liệu Đội bay nội địa Vi Vu Air & Đơn đặt vé mẫu (21/12/2026 – 11/02/2027)

Bộ dữ liệu chuẩn hóa nghiệp vụ khai thác hàng không (**OCC + DCS**) và sàn bán vé (**Booking Platform**), tự động nạp khi khởi động dự án và đồng thời xuất đầy đủ sang **CSV / JSON / SQL** để phục vụ quản trị, kiểm thử và báo cáo đồ án.

## 1. Tổng quan số liệu
- **Thời gian lịch bay:** `2026-12-21` → `2027-02-11` (**53 ngày** sát mốc cận Tết 11/02/2027)
- **Mạng bay nội địa:** **8 sân bay** (`SGN`, `HAN`, `DAD`, `PQC`, `CXR`, `DLI`, `HPH`, `VCA`)
- **Đội tàu bay:** **8 tàu bay** thuộc 4 đội khai thác (7 `ACTIVE`, 1 `MAINTENANCE`: `VN-A608`) + **6 khung bảo dưỡng** (`A_CHECK`, `C_CHECK`, `AOG_REPAIR`)
- **Tổng số chuyến bay:** **400 chuyến** (`PUBLISHED`: 392, `DRAFT`: 8 | `SCHEDULED`: 373, `DELAYED`: 25, `CANCELLED`: 2)
- **Đơn đặt vé & Check-in mẫu:** **24 đơn đặt vé** (**36 hành khách**, **34 hồ sơ DCS** trong `airline_checkins`)

## 2. Danh sách 4 đội tàu bay nội địa
| Đội khai thác | Tàu bay | Loại máy bay | Căn cứ | Trạng thái | Số chuyến (53 ngày) |
|---|---|---|---|---|---:|
| Đội 1 · Trục Bắc–Nam (A321neo) | `VN-A601` | Airbus A321neo | `SGN` | `ACTIVE` | 114 |
| Đội 1 · Trục Bắc–Nam (A321neo) | `VN-A602` | Airbus A321neo | `HAN` | `ACTIVE` | 40 |
| Đội 2 · Trục Miền Trung & Tây Nguyên (A320neo) | `VN-A603` | Airbus A320neo | `DAD` | `ACTIVE` | 52 |
| Đội 2 · Trục Miền Trung & Tây Nguyên (A320neo) | `VN-A604` | Airbus A320neo | `SGN` | `ACTIVE` | 42 |
| Đội 3 · Trục Biển Đảo & Du lịch (A320) | `VN-A605` | Airbus A320 | `SGN` | `ACTIVE` | 63 |
| Đội 3 · Trục Biển Đảo & Du lịch (A320) | `VN-A607` | Airbus A320 | `CXR` | `ACTIVE` | 48 |
| Đội 4 · Thân rộng & Dự phòng (B787-9 / A321) | `VN-A606` | Boeing 787-9 | `SGN` | `ACTIVE` | 41 |
| Đội 4 · Thân rộng & Dự phòng (B787-9 / A321) | `VN-A608` | Airbus A321 | `HAN` | `MAINTENANCE` | 0 |

## 3. Quy ước 3 mốc giờ hàng không trong bộ dữ liệu
| Mốc thời gian | Cột CSV / JSON | Cột DB (`airline_db.flights`) | Ý nghĩa vận hành |
|---|---|---|---|
| **Giờ khởi hành kế hoạch (STD)** | `original_departure_time` | `original_departure_time` | Giờ đẩy tàu (off-block) theo lịch gốc |
| **Giờ khởi hành điều chỉnh (ETD)** | `departure_time` | `departure_time` | `STD + delay_minutes` (nếu hoãn) |
| **Giờ cất cánh dự kiến / thực tế (ATD)** | `planned_takeoff_time` / `actual_departure_time` | `actual_departure_time` | Sau thời gian lăn ra đường băng (`taxi_out` 8–19p); `actual_departure_time` có giá trị với chuyến đã cất cánh/hạ cánh |
| **Giờ hạ cánh kế hoạch / thực tế (STA/ATA)** | `arrival_time` / `actual_arrival_time` | `arrival_time` / `actual_arrival_time` | Giờ vào bến kế hoạch và thực tế chạm đường băng + lăn vào bãi |

## 4. Danh mục 24 đơn đặt vé mẫu theo kịch bản demo
Tài khoản khách hàng mẫu (`user_db`, mật khẩu `user123`): `khach1@vivuair.vn`, `khach2@vivuair.vn`, `khach3@vivuair.vn`, `khach4@vivuair.vn`.

| Mã PNR | Chuyến bay | Trạng thái đơn | Số khách | Kịch bản kiểm thử |
|---|---|---|---:|---|
| `VV260001` | `VV101-2026-12-21` (SGN→HAN) | `CONFIRMED` | 2 | Chuyến đã chốt sổ (LANDED) · Nhóm 2 khách Thương gia đã lên tàu (BOARDED) |
| `VV260002` | `VV101-2026-12-21` (SGN→HAN) | `CONFIRMED` | 2 | Chuyến đã chốt sổ (LANDED) · Khách Phổ thông BOARDED + có hỗ trợ xe lăn WCHR |
| `VV260003` | `VV101-2026-12-21` (SGN→HAN) | `CONFIRMED` | 1 | Chuyến đã chốt sổ (LANDED) · Khách No-show đã bốc dỡ hành lý an ninh (PPBM Offloaded) |
| `VV260004` | `VV601-2026-12-21` (SGN→HAN) | `CONFIRMED` | 1 | Demo Quầy DCS · Khách đã Check-in quầy có hành lý quá cước CHƯA lên tàu (test chặn chốt chuyến PPBM & Bốc dỡ) |
| `VV260005` | `VV601-2026-12-21` (SGN→HAN) | `CONFIRMED` | 1 | Demo Quầy DCS · Khách đã Check-in Online (test Quét nhanh Boarding Pass hoặc Đổi ghế tại quầy) |
| `VV260006` | `VV601-2026-12-21` (SGN→HAN) | `CONFIRMED` | 2 | Demo Quầy DCS · Nhóm 2 khách CHƯA check-in (1 đã chọn ghế 6A, 1 chưa chọn ghế NULL — test cấp ghế tại quầy) |
| `VV260007` | `VV601-2026-12-21` (SGN→HAN) | `CONFIRMED` | 2 | Demo Quầy DCS · Khách Thương gia đã lên tàu (BOARDED) + khách nhỏ UMNR chưa check-in |
| `VV260008` | `VV215-2026-12-21` (SGN→VCA) | `PENDING_PAYMENT` | 1 | Đơn đang giữ chỗ chờ thanh toán 10 phút (PENDING_PAYMENT) |
| `VV260009` | `VV215-2026-12-21` (SGN→VCA) | `EXPIRED` | 1 | Đơn quá hạn 10 phút tự động hủy & nhả ghế (EXPIRED) |
| `VV260010` | `VV215-2026-12-21` (SGN→VCA) | `CONFIRMED` | 1 | Đã thanh toán · Không chọn ghế trước (seat=NULL) tuyến SGN → Cần Thơ (VCA) |
| `VV260011` | `VV904-2026-12-24` (SGN→HAN) | `CANCELLED_BY_AIRLINE` | 2 | Chuyến bị HÃNG HỦY (VV904) · Đủ điều kiện đổi vé miễn phí cùng tuyến (CANCELLED_BY_AIRLINE) |
| `VV260012` | `VV904-2026-12-24` (SGN→HAN) | `REFUND_PENDING` | 1 | Yêu cầu hoàn tiền đang chờ Admin Sàn duyệt (REFUND_PENDING) |
| `VV260013` | `VV101-2026-12-23` (SGN→HAN) | `REFUNDED` | 1 | Đã duyệt & hoàn tiền thành công (REFUNDED) |
| `VV260014` | `VV301-2026-12-22` (SGN→PQC) | `CANCELLED` | 1 | Khách tự hủy vé (CANCELLED · ticket_status=CANCELLED ở DCS) |
| `VV260015` | `VV905-2026-12-24` (SGN→HAN) | `EXCHANGED` | 1 | Đơn đã đổi chuyến miễn phí từ VV904 sang VV905 (EXCHANGED) |
| `VV260016` | `VV102-2026-12-23` (HAN→SGN) | `CONFIRMED` | 2 | Đơn trên chuyến bị HOÃN (DELAYED) để kiểm tra cảnh báo chậm giờ |
| `VV260017` | `VV211-2026-12-22` (SGN→DLI) | `CONFIRMED` | 3 | Gia đình 3 người tuyến SGN → Đà Lạt (DLI) · Dùng voucher VIVU10 + 1 trẻ em UMNR |
| `VV260018` | `VV315-2027-01-16` (CXR→HPH) | `CONFIRMED` | 2 | Tuyến biển Cam Ranh (CXR) → Hải Phòng (HPH) · Vé Premium có dịch vụ thêm |
| `VV260019` | `VV203-2026-12-28` (DAD→SGN) | `CONFIRMED` | 1 | Tuyến Đà Nẵng (DAD) → TP.HCM (SGN) · Đã Check-in Online sẵn |
| `VV260020` | `VV301-2026-12-25` (SGN→PQC) | `CONFIRMED` | 1 | Tuyến TP.HCM (SGN) → Phú Quốc (PQC) · Hạng Thương gia dùng voucher VIVUBUSINESS |
| `VV270021` | `VV603-2027-02-06` (SGN→CXR) | `CONFIRMED` | 2 | Cao điểm Tết 06/02/2027 · Tuyến SGN → Cam Ranh (CXR) trên Boeing 787-9 |
| `VV270022` | `VV311-2027-02-08` (CXR→HAN) | `CONFIRMED` | 2 | Cao điểm Tết 09/02/2027 · Tuyến Cam Ranh (CXR) → Hà Nội (HAN) · Gia đình 2 người + WCHR |
| `VV270023` | `VV101-2027-02-10` (SGN→HAN) | `CONFIRMED` | 1 | Cao điểm Tết 10/02/2027 · Tuyến SGN → HAN (đặt sớm không chọn ghế) |
| `VV270024` | `VV101-2027-02-11` (SGN→HAN) | `CONFIRMED` | 2 | Ngày sát cuối 11/02/2027 · Tuyến SGN → HAN (2 khách về quê đón Tết) |

## 5. Các tệp dữ liệu trong thư mục này
- `01_aircraft_fleet.csv` / `.json` — Hồ sơ 8 tàu bay (4 đội bay nội địa)
- `02_flights_domestic_400.csv` / `.json` — Đúng 400 chuyến bay xoay vòng khép kín đến `11/02/2027`
- `03_aircraft_maintenance.csv` / `.json` — 6 khung lịch bảo dưỡng định kỳ & đột xuất
- `04_sample_bookings_and_checkins.csv` / `.json` — 24 đơn đặt vé & 36 hành khách / hồ sơ DCS
- `05_seed_all_databases.sql` — Script SQL nạp trọn bộ 4 cơ sở dữ liệu (`user_db`, `airline_db`, `flight_db`, `booking_db`)
