# Hướng dẫn tự viết API giả "airline-api"

Tài liệu này chỉ **hướng làm và các lưu ý** để bạn tự viết một service mô phỏng hệ thống của hãng bay (đặt tên `airline-api`), dùng làm **nguồn dữ liệu chính** cho flight-service, thay cho SerpApi. Không có code hoàn chỉnh, chỉ có khung và đoạn mẫu ngắn cho những chỗ dễ sai.

> Theo góp ý của thầy: *"Chủ động xây dựng bộ dữ liệu mẫu theo kịch bản. Không bắt buộc dùng Google Flights/SerpApi, tránh phụ thuộc bên thứ ba."* và *"giải thích lý do chọn đồng bộ/bất đồng bộ, cách xử lý khi một service gặp sự cố"*. `airline-api` đáp ứng cả hai: dữ liệu do nhóm kiểm soát, và là một phụ thuộc ngoài có thể làm chậm hoặc lỗi để chứng minh khả năng chịu lỗi.

## Trạng thái: ĐÃ TRIỂN KHAI (06/12/2026)

Phần lớn hướng dẫn bên dưới đã được làm. Tài liệu này giữ nguyên để làm căn cứ thiết kế; dưới đây là những gì **thực tế đã có** và chỗ **khác** so với hướng dẫn.

| Hạng mục | Trạng thái | Vị trí |
|---|---|---|
| Module `airline-api` (cổng 8084, không database, đăng ký Eureka) | ✅ | `backend/airline-api/` |
| Sinh chuyến tất định theo (số hiệu, ngày), giá dao động -10%..+10% | ✅ | `FlightGenerator` |
| Chuyến kịch bản VV902, VV903 (DELAYED), VV904 (CANCELLED); VV901, VV905 là chuyến thường | ✅ | `FlightGenerator` |
| `GET /v1/flights` (một ngày hoặc khoảng ngày, tối đa 31), `/v1/flights/{số hiệu}?date=`, `/v1/airports`, `/v1/health` | ✅ | `FlightController` |
| Admin quản lý chuyến bay: danh sách (`GET /v1/admin/flights`), tạo mới (`POST /v1/admin/flights`), sửa giờ/giá (`PUT /v1/admin/flights/{số hiệu}`), nhật ký thao tác (`GET /v1/admin/audit`, tối đa 200 dòng) | ✅ | `AdminController`, `FlightCatalogService`, `AuditLogService` (08/12) |
| Admin đổi trạng thái chuyến (hoãn, hủy, khôi phục) có kiểm tra chuyển trạng thái hợp lệ | ✅ | `POST /v1/admin/flights/{số hiệu}/status` |
| Giả lập sự cố (độ trễ, tỉ lệ lỗi 503), không áp lên `/admin` và `/health` | ✅ | `POST /v1/admin/chaos` |
| Khóa nội bộ `X-Internal-Key` cho `/v1/admin/**`, chưa cấu hình thì khóa luôn | ✅ | `WebConfig`, biến `AIRLINE_API_INTERNAL_KEY` |
| Gateway KHÔNG định tuyến sang `airline-api` | ✅ | |
| flight-service: `FlightDataProvider` + `RestFlightDataProvider` + `SampleFlightDataProvider` | ✅ | `flight-service/.../provider/` |
| Kéo lúc khởi động + định kỳ (15 phút) + admin bấm tay; upsert theo `externalId`; không xóa chuyến, không đụng ghế chuyến cũ | ✅ | `FlightSyncService` |
| Ghế dựng sẵn cho VV901 (còn 1 ghế 10F) và VV905 (hết ghế thương gia) thuộc flight-service | ✅ | `ScenarioSeatRules` |
| Timeout 1s/3s, Retry 2 lần, Circuit Breaker (Resilience4j) | ✅ | `RestFlightDataProvider`, `application.yml` |
| Dự phòng: airline-api chết thì giữ dữ liệu cũ; DB trống thì dùng dữ liệu mẫu | ✅ | `FlightSyncService` |
| Nút "Đồng bộ từ hãng bay" ở trang admin, `GET /api/flights/sync/status` | ✅ | `FlightsPage.js` |
| **Đổi trạng thái chuyến qua RabbitMQ** (`airline.exchange` → `flight.status.queue` → `flight.exchange`) | ✅ | `AirlineEventPublisher`, `FlightStatusEventListener`, `FlightEventListener` (08/12). Nếu RabbitMQ lỗi, admin vẫn lưu được kèm cảnh báo và kéo định kỳ 15 phút làm dự phòng |
| Hủy hàng loạt vé khi hãng hủy chuyến (`CANCELLED_BY_AIRLINE`), hoàn 100% (`refundAmount`), thông báo khách (`FLIGHT_CANCELLED` / `FLIGHT_DELAYED`), thử lại 3 lần + DLQ | ✅ | `booking-service` (`FlightEventListener`, `RabbitConfig`), chi tiết xem `docs/kich-ban-hang-huy-chuyen.md` |
| Cấu hình thứ tự aspect `circuitBreakerAspectOrder` | ⚠️ **không có hiệu lực** (đã bỏ khỏi cấu hình) | Retry mặc định bao ngoài CircuitBreaker nên **mỗi lần thử lại tính là một lần gọi** (một lần đồng bộ lỗi = 2 lần gọi). Cấu hình hiện tại: cần 6 lần gọi mới xét tỉ lệ lỗi, ngưỡng 60%, nên mạch mở sau **khoảng 2–3 lần đồng bộ lỗi liên tiếp** (2 nếu trong cửa sổ trượt còn các lần gọi thành công trước đó, 3 nếu bắt đầu từ trạng thái mới) |

**Khác với hướng dẫn gốc:**
- `externalId` có dạng `VV101-2026-12-10` (số hiệu + ngày bay gốc), do `airline-api` cấp.
- Khớp chuyến cũ: nếu `externalId` chưa có thì khớp theo (số hiệu, ngày bay). Nhờ vậy dữ liệu cũ trong DB được nhận ra, **không tạo trùng**.
- Chuyến mới đã cất cánh thì không tạo; chuyến đã `CANCELLED` ở flight-service thì giữ nguyên `CANCELLED`.
- Giờ VV902 ("sắp bay") được chốt **một lần lúc `airline-api` khởi động** (bây giờ + 2 giờ), không trôi theo từng lần gọi.

### Cách chạy và thử nhanh
```bash
cd backend
cp .env.example .env            # lần đầu: điền AIRLINE_API_INTERNAL_KEY (openssl rand -hex 16)
./mvnw -DskipTests clean package
./run-airline-api.sh            # terminal 1 (cổng 8084), chạy TRƯỚC flight-service
./run-flight-service.sh         # terminal 2
```
```bash
set -a; . ./.env; set +a; A=http://localhost:8084; J='Content-Type: application/json'

# Dữ liệu tất định: gọi hai lần cho kết quả giống hệt
curl "$A/v1/flights?from=SGN&to=HAN&date=$(date -v+5d +%F)"

# Hãng hoãn một chuyến
curl -X POST "$A/v1/admin/flights/VV101/status?date=$(date -v+5d +%F)" -H "$J" \
  -H "X-Internal-Key: $AIRLINE_API_INTERNAL_KEY" \
  -d '{"status":"DELAYED","reason":"Sự cố kỹ thuật","newDepartureTime":"'$(date -v+5d +%F)'T09:00:00"}'

# Giả lập sự cố: chậm 5 giây, hoặc lỗi 100%, hoặc tắt
curl -X POST $A/v1/admin/chaos -H "$J" -H "X-Internal-Key: $AIRLINE_API_INTERNAL_KEY" -d '{"enabled":true,"latencyMs":5000,"errorRate":0}'
curl -X POST $A/v1/admin/chaos -H "$J" -H "X-Internal-Key: $AIRLINE_API_INTERNAL_KEY" -d '{"enabled":true,"latencyMs":0,"errorRate":1}'
curl -X POST $A/v1/admin/chaos -H "$J" -H "X-Internal-Key: $AIRLINE_API_INTERNAL_KEY" -d '{"enabled":false,"latencyMs":0,"errorRate":0}'
```
Rồi vào trang admin → **Chuyến bay** → bấm **"↻ Đồng bộ từ hãng bay"** (hoặc chờ 15 phút) để flight-service lấy dữ liệu mới. Trạng thái Circuit Breaker và kết quả lần đồng bộ gần nhất hiện ngay trên thanh đó (hoặc `GET /api/flights/sync/status`).

### Kết quả kiểm thử đã làm
| Ca | Kết quả |
|---|---|
| Tất định: hai lần gọi cùng truy vấn | Giống hệt từng byte |
| Đầu vào sai (ngày quá khứ, mã sân bay sai, khoảng ngày sai, thiếu tham số) | 400 |
| Không có chuyến | 404 |
| Admin không khóa / sai khóa | 401 |
| Hủy rồi khôi phục | 400 "đã bị hủy, không thể đổi lại" |
| Chaos bật rồi tắt được; `/health` và `/admin` vẫn gọi được khi chaos bật | Đạt |
| Khởi động flight-service: chuyến cũ được nhận ra | Tạo 0, cập nhật 341, không chuyến trùng |
| Giá ở flight-service khớp giá của airline-api | Khớp |
| Khách thường gọi `POST /api/flights/sync` | 403 |
| Hãng hoãn VV101, admin đồng bộ | Trạng thái và giờ mới, không tạo chuyến mới |
| Airline-api chậm 5 giây | Timeout sau 3 giây, thử lại, giữ dữ liệu cũ (6,5 giây); tìm chuyến vẫn 200 trong 0,12 giây |
| Airline-api lỗi 100% | Mạch OPEN sau 2–3 lần đồng bộ; các lần sau bị chặn trong 7ms (không chờ) |
| Tắt chaos, đợi 30 giây | HALF_OPEN rồi CLOSED, tự phục hồi |
| Khởi động flight-service khi airline-api tắt (2 lỗi lúc khởi động), rồi bật airline-api | Mạch giữ CLOSED qua các lần đồng bộ thành công (không mở oan) |
| Airline-api tắt hẳn, DB đang có dữ liệu | Tìm chuyến vẫn chạy bằng dữ liệu cũ; đồng bộ trả "giữ nguyên dữ liệu cũ" |
| Airline-api tắt hẳn, DB trống | Dùng dữ liệu mẫu dự phòng (325 chuyến), VV901 còn 1 ghế, VV905 hết ghế thương gia |

## 0. Quyết định cần chốt trước khi viết dòng code nào

| Câu hỏi | Khuyến nghị | Lý do |
|---|---|---|
| Có cần làm `airline-api` không? | **Chưa bắt buộc.** Hiện luồng chính đã chạy bằng dữ liệu kịch bản trong flight-service. Chỉ nên làm sau khi 4 kịch bản ở Ý 3 của thầy (tranh chấp ghế, hết giờ giữ, thanh toán thất bại, hủy vé) đã chạy đúng. | Thầy nhấn mạnh các kịch bản đó, không phải số lượng service |
| Giá trị lớn nhất của `airline-api` là gì? | Làm **một phụ thuộc ngoài có độ trễ và lỗi giả lập**, để demo Timeout, Retry, Circuit Breaker, Fallback (Ý 5) | Đây là chỗ dùng Resilience4j một cách tự nhiên |
| Có cần database không? | **Không.** Sinh dữ liệu theo quy tắc, giữ vài thay đổi trạng thái trong bộ nhớ | Ít việc, khởi động là có dữ liệu, không lệch với MySQL |
| Ai là "nguồn sự thật" khi đặt vé? | **flight-service** | `airline-api` chỉ cung cấp lịch bay, giá, trạng thái; ghế và việc đặt vẫn do flight-service/booking-service sở hữu |
| booking-service có được gọi `airline-api` không? | **Không** | Giữ ranh giới trách nhiệm: booking chỉ nói chuyện với flight-service |

## 1. `airline-api` nằm ở đâu trong kiến trúc

```
Trình duyệt ─► api-gateway ─► flight-service ──(đồng bộ, HTTP)──► airline-api   (mô phỏng hãng bay)
                    │              │  ▲                               │
                    │              │  └── RabbitMQ: flight.status.changed ◄── (bất đồng bộ)
                    │              ▼
                    │         flight_db (lịch bay + ghế)   ◄── nguồn sự thật cho đặt vé
                    └─► booking-service ──Feign──► flight-service
```

Điểm bắt buộc:
- **Gateway KHÔNG định tuyến sang `airline-api`.** Đây là service nội bộ, người dùng không bao giờ gọi trực tiếp.
- **flight-service là bên gọi (consumer).** Nó kéo lịch bay về, lưu vào `flight_db`, rồi mọi chức năng khác (tìm chuyến, giữ ghế, đặt vé) chỉ đọc `flight_db`. Nhờ vậy `airline-api` chết thì hệ thống vẫn bán vé được với dữ liệu đã kéo về.

## 2. Phân chia dữ liệu: cái nào của `airline-api`, cái nào của flight-service

Đây là chỗ dễ nhầm nhất khi chuyển từ dữ liệu kịch bản hiện tại sang `airline-api`.

| Dữ liệu | Chủ sở hữu | Ghi chú |
|---|---|---|
| Lịch bay (số hiệu, tuyến, giờ đi/đến) | `airline-api` | |
| Giá cơ bản của chuyến | `airline-api` | Giá của mỗi hạng vẫn tính bằng hệ số ở booking |
| **Trạng thái chuyến** (SCHEDULED, DELAYED, CANCELLED) | `airline-api` | Hãng quyết định hoãn/hủy |
| Sơ đồ ghế và **trạng thái từng ghế** (AVAILABLE, HELD, BOOKED) | **flight-service** | Tồn kho chỗ nằm ở hệ thống bán vé |
| Kịch bản "chỉ còn 1 ghế", "hết ghế thương gia" (VV901, VV905) | **flight-service** | Là **trạng thái ghế**, không phải thông tin của hãng |
| Kịch bản "chuyến trễ", "chuyến hủy" (VV903, VV904) | `airline-api` | Là **trạng thái chuyến** |

> **Lưu ý:** nếu đưa luôn ghế vào `airline-api` thì flight-service không còn là nơi nhất quán dữ liệu ghế, kéo theo mọi logic giữ ghế phải viết lại. Đừng làm vậy.

## 3. Hợp đồng API (viết cái này trước, rồi mới code)

Quy ước chung: đường dẫn bắt đầu bằng `/v1`; thời gian ISO-8601 giờ địa phương không có múi giờ (`2026-12-10T06:15:00`); tiền là số nguyên VND; lỗi có dạng `{"status":400,"message":"..."}` giống các service hiện tại.

### 3.1. Dữ liệu chuyến bay
```json
{
  "flightNumber": "VV101",
  "airline": "Vi Vu Air",
  "from": "SGN",
  "to": "HAN",
  "departureTime": "2026-12-10T06:15:00",
  "arrivalTime": "2026-12-10T08:25:00",
  "baseFare": 1290000,
  "status": "SCHEDULED",
  "statusReason": null
}
```

### 3.2. Các endpoint

| Phương thức | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/v1/flights?from=SGN&to=HAN&date=2026-12-10` | Danh sách chuyến theo tuyến và ngày, đã sắp theo giờ đi |
| GET | `/v1/flights?from=SGN&to=HAN&dateFrom=...&dateTo=...` | Theo khoảng ngày (để flight-service kéo trước nhiều ngày một lần, ít cuộc gọi hơn) |
| GET | `/v1/flights/{flightNumber}?date=2026-12-10` | Một chuyến |
| GET | `/v1/airports` | Danh sách sân bay |
| POST | `/v1/admin/flights/{flightNumber}/status?date=...` | Đổi trạng thái (hoãn/hủy). Body: `{"status":"DELAYED","newDepartureTime":"...","reason":"Thời tiết"}` |
| POST | `/v1/admin/chaos` | Bật/tắt lỗi giả lập. Body: `{"latencyMs":3000,"errorRate":0.3,"enabled":true}` |
| GET | `/v1/health` | Kiểm tra sống |

> **Gợi ý bớt việc:** nếu muốn gọn, bỏ khoảng ngày và `chaos`, thêm lại khi cần. Nhưng `chaos` chính là thứ biến `airline-api` từ "thêm một service" thành "có giá trị để demo".

## 4. Cách sinh dữ liệu: phải **tất định** (deterministic)

Lỗi hay gặp nhất: dùng số ngẫu nhiên mỗi lần gọi, khiến cùng một truy vấn trả hai kết quả khác nhau (giá và giờ nhảy loạn, số hiệu đổi). Demo sẽ không lặp lại được.

Cách đúng: **hạt giống cố định theo (tuyến, ngày)**.

```java
// Cùng (tuyến, ngày) luôn cho ra cùng kết quả
Random rnd = new Random(Objects.hash(from, to, date.toString()));
int variation = rnd.nextInt(21) - 10;           // giá lệch -10% đến +10% quanh giá gốc của tuyến
long fare = Math.round(routeBaseFare * (100 + variation) / 100.0 / 1000) * 1000;
```

Quy tắc đề xuất:
- Mỗi tuyến có **bảng khung giờ cố định** (ví dụ SGN→HAN: 06:00, 09:30, 13:00, 18:30) và **giá gốc cố định**; chỉ phần dao động theo ngày là sinh từ hạt giống.
- **Số hiệu chuyến cố định** theo (tuyến, khung giờ) để cùng một chuyến mỗi ngày giữ cùng số hiệu.
- Ngày tính **tương đối "hôm nay + n"**, không ghi cứng ngày (để lúc nào demo cũng có chuyến).
- Chuyến kịch bản (VV9xx) tách thành danh sách riêng, luôn trả đúng đặc điểm đã định (xem mục 6).

## 5. Khung dự án (kiểu sinh viên, ngắn gọn)

```
backend/airline-api/
├── pom.xml                      (spring-boot-starter-web, eureka-client; KHÔNG cần JPA/MySQL)
└── src/main/java/com/example/airlineapi/
    ├── AirlineApiApplication.java
    ├── controller/FlightController.java      (/v1/flights...)
    ├── controller/AdminController.java       (/v1/admin/...)
    ├── service/FlightGenerator.java          (sinh chuyến theo mục 4)
    ├── service/StatusOverrideService.java    (giữ thay đổi trạng thái trong bộ nhớ: Map<khóa, trạng thái>)
    ├── service/ChaosService.java             (độ trễ + tỉ lệ lỗi)
    └── dto/FlightData.java
```

Việc cần làm:
1. Thêm `<module>airline-api</module>` vào `backend/pom.xml`.
2. `application.yml`: `server.port: 8084`, `spring.application.name: airline-api`, đăng ký Eureka giống các service khác.
3. **Không** thêm route trong `api-gateway`.
4. `ChaosService` gắn vào một `Filter` hoặc `HandlerInterceptor` chỉ áp dụng cho `/v1/flights/**` (không áp lên `/v1/admin/**` và `/v1/health`, nếu không bạn sẽ không tắt được lỗi giả lập).

```java
// ChaosService: gọi ở đầu mỗi request tới /v1/flights/**
public void apply() {
    if (!enabled) return;
    if (latencyMs > 0) Thread.sleep(latencyMs);
    if (random.nextDouble() < errorRate) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
}
```

## 6. Chuyển dữ liệu kịch bản sang `airline-api`

Hiện tại các chuyến VV901–VV905 do `DataInitializer` của flight-service sinh. Khi có `airline-api`:

| Chuyến | Phần của `airline-api` | Phần của flight-service |
|---|---|---|
| VV901 (tranh chấp ghế) | Chuyến bình thường | Khi sinh ghế, **đánh dấu BOOKED** 59 ghế, chỉ để lại 10F |
| VV902 (sắp bay) | Giờ bay = bây giờ + 2 giờ | Không |
| VV903 (trễ) | Trạng thái DELAYED | Chép trạng thái |
| VV904 (hủy) | Trạng thái CANCELLED | Chép trạng thái |
| VV905 (hết ghế thương gia) | Chuyến bình thường | Khi sinh ghế, **đánh dấu BOOKED** hàng 1–2 |

Cách giữ phần "ghế dựng sẵn" ở flight-service: danh sách số hiệu kịch bản nằm trong cấu hình (ví dụ `scenario.seats.VV901=only:10F`), và logic đó chạy ngay sau khi tạo ghế cho chuyến mới.

> **Lưu ý:** đừng để hai nơi cùng sinh chuyến kịch bản. Khi chuyển sang `airline-api`, **xóa** phần sinh chuyến tương ứng trong `DataInitializer`, nếu không sẽ có chuyến trùng.

## 7. Phía flight-service: cách "kéo" dữ liệu về

### 7.1. Tách một interface (để nguồn dữ liệu thay được)
```java
interface FlightDataProvider {
    List<FlightData> fetch(String from, String to, LocalDate dateFrom, LocalDate dateTo);
}
```
- `SampleFlightDataProvider`: chính là phần `DataInitializer` hiện tại.
- `RestFlightDataProvider`: gọi HTTP sang `airline-api`.
- Chọn cái nào bằng cấu hình (`flight.provider=rest|sample`). Đổi nguồn không phải sửa logic nghiệp vụ.

### 7.2. Khi nào kéo? **Không kéo mỗi lần khách tìm chuyến.**
| Cách | Ưu | Nhược | Khuyến nghị |
|---|---|---|---|
| Kéo mỗi lần khách tìm | Luôn mới | Chậm, `airline-api` lỗi là tìm chuyến hỏng | Không nên |
| **Kéo lúc khởi động + định kỳ (`@Scheduled`, ví dụ 15 phút) cho 14 ngày tới** | Tìm chuyến chỉ đọc DB, nhanh và chịu lỗi tốt | Dữ liệu trễ tối đa một chu kỳ | **Chọn cái này** |
| Hãng đẩy sự kiện khi có thay đổi | Gần thời gian thực | Phải thêm RabbitMQ chiều hãng → flight | Dùng cho **đổi trạng thái** (mục 8) |

### 7.3. Quy tắc "upsert" (cập nhật hoặc thêm) khi kéo về
- Khóa nhận diện chuyến: **(số hiệu, giờ cất cánh gốc)**. Nếu hãng dời giờ thì không tạo chuyến mới mà **cập nhật chuyến cũ**. Muốn vậy, `airline-api` nên trả thêm một mã ổn định (`flightId` dạng `VV101-2026-12-10`) và flight-service lưu mã đó.
- **Không bao giờ xóa** chuyến đã có vé. Chuyến biến mất khỏi nguồn thì đánh dấu, không xóa.
- Giá thay đổi **không ảnh hưởng vé đã đặt** (giá được lưu cùng vé lúc đặt, đã có).
- Chuyến mới: gọi `createDefaultSeatsIfEmpty` để sinh 60 ghế. Chuyến đã có: **không đụng vào ghế**.
- Sau mỗi đợt kéo, xóa cache tìm chuyến (`flightSearch`).

## 8. Đổi trạng thái chuyến (hoãn/hủy): dùng bất đồng bộ

Kịch bản "admin hủy chuyến → hủy hàng loạt booking → thông báo" trong gợi ý của thầy:

```
POST /v1/admin/flights/VV909/status  (airline-api)
  └─► publish RabbitMQ: flight.status.changed  { flightNumber, date, status, reason }
        ├─► flight-service: cập nhật trạng thái chuyến, xóa cache
        │      └─► publish: booking.flight-cancelled { flightId }
        │              └─► booking-service: hủy hàng loạt đơn, hoàn 100%, gửi thông báo
        └─► (user-service nhận thông báo qua kênh sẵn có)
```

Lý do chọn bất đồng bộ (để trả lời thầy): một chuyến có thể có hàng trăm đơn; không giữ request của admin chờ; booking-service tạm chết thì sự kiện vẫn nằm trong queue và được xử lý khi sống lại.

Lưu ý:
- Xử lý sự kiện phải **idempotent** (nhận hai lần vẫn chỉ hủy một lần).
- Hủy hàng loạt nên chạy theo lô, và ghi lại đơn nào đã xử lý.
- Trạng thái hợp lệ chỉ đi theo: `SCHEDULED → DELAYED → SCHEDULED/CANCELLED`, `SCHEDULED → CANCELLED`. Từ chối chuyển trạng thái ngược lại (ví dụ CANCELLED → SCHEDULED).

## 9. Chịu lỗi: chỗ dùng Resilience4j

Đặt ở **flight-service**, phía gọi `airline-api`:

| Cơ chế | Cấu hình gợi ý | Dùng khi |
|---|---|---|
| Timeout | 2–3 giây | `airline-api` chậm (bật `latencyMs`) |
| Retry | tối đa 2–3 lần, chờ tăng dần | Chỉ với **GET** (an toàn lặp lại) |
| Circuit Breaker | mở khi lỗi ≥ 50% trong 10 lần gọi, thử lại sau 30 giây | `airline-api` chết hoặc lỗi liên tục |
| Fallback | Giữ dữ liệu cũ trong DB, ghi log, **không làm hỏng** luồng tìm chuyến | Mọi trường hợp lỗi |

Kết quả cần chứng minh được (đưa vào bảng kịch bản của báo cáo):
- Tắt `airline-api`: **tìm chuyến và đặt vé vẫn chạy** với dữ liệu đã kéo; log báo "không kéo được lịch bay".
- Bật `latencyMs=5000`: lần kéo bị timeout, hệ thống không treo.
- Bật `errorRate=1`: Circuit Breaker mở, các lần gọi sau bị chặn ngay (không chờ), sau 30 giây thử lại.

## 10. Bảo mật nội bộ

- `airline-api` **không có JWT** vì không đi qua Gateway, nhưng các endpoint `/v1/admin/**` nên yêu cầu header `X-Internal-Key` với giá trị đọc từ biến môi trường (không ghi cứng vào file). Thiếu hoặc sai trả 401.
- Không mở cổng 8084 ra ngoài khi chạy Docker (chỉ để trong mạng nội bộ của compose).
- Không lưu khóa hay mật khẩu vào mã nguồn.

## 11. Lộ trình từng bước (mỗi bước chạy được và kiểm chứng được)

| Bước | Việc | Cách kiểm chứng |
|---|---|---|
| 1 | Khung dự án + `GET /v1/health`, đăng ký Eureka | Thấy `AIRLINE-API` ở http://localhost:8761 |
| 2 | `FlightGenerator` sinh chuyến tất định, `GET /v1/flights` | Gọi hai lần cùng truy vấn: kết quả giống hệt |
| 3 | Chuyến kịch bản VV902–VV905 trả đúng trạng thái và giờ | Gọi `/v1/flights/VV904` thấy CANCELLED |
| 4 | Ở flight-service: `FlightDataProvider` + `RestFlightDataProvider` + job kéo định kỳ + upsert | Khởi động: `flight_db` có chuyến từ `airline-api`; chạy lại không tạo trùng |
| 5 | Chuyển phần "ghế dựng sẵn" (VV901, VV905) sang cấu hình ở flight-service; xóa phần sinh chuyến trong `DataInitializer` | Không còn chuyến trùng; VV901 còn đúng 1 ghế |
| 6 | `ChaosService` + Resilience4j ở flight-service | Ba kịch bản ở mục 9 |
| 7 | `status` + RabbitMQ + hủy hàng loạt | Kịch bản "admin hủy chuyến" |

## 12. Những lỗi hay gặp (lưu ý tổng hợp)

1. **Dữ liệu ngẫu nhiên không tất định** (mục 4): demo không lặp lại được.
2. **Gateway lỡ định tuyến sang `airline-api`**: lộ API nội bộ và endpoint admin.
3. **Để booking-service gọi thẳng `airline-api`**: phá ranh giới, và booking chết theo khi hãng lỗi.
4. **Kéo dữ liệu mỗi lần khách tìm chuyến**: chậm, và `airline-api` lỗi làm hỏng tìm chuyến.
5. **Xóa chuyến đã có vé khi đồng bộ**: mất liên kết vé với chuyến. Chỉ đánh dấu.
6. **Ghi đè ghế khi kéo lại chuyến cũ**: làm mất ghế đã có người đặt. Chỉ sinh ghế cho chuyến mới.
7. **Hai nơi cùng sinh chuyến kịch bản**: chuyến trùng, ghế trùng.
8. **`chaos` áp lên cả `/admin` và `/health`**: bật lỗi xong không tắt được.
9. **Retry với POST**: có thể gây thao tác lặp. Chỉ retry GET.
10. **Xử lý sự kiện không idempotent**: nhận hai lần thì hủy hai lần, hoàn tiền hai lần.
11. **Giờ giấc**: dùng giờ địa phương không múi giờ nhất quán ở cả ba nơi (airline-api, DB, giao diện).
12. **Làm quá sớm**: nếu bốn kịch bản của thầy chưa xong thì chưa nên làm `airline-api`.
13. **Quên cập nhật tài liệu và báo cáo**: ghi rõ `airline-api` là mô phỏng, không phải hệ thống thật.

## 13. Gợi ý trả lời khi thầy hỏi

- **"Vì sao có thêm `airline-api`?"** Để có một phụ thuộc ngoài kiểm soát được: bật độ trễ và lỗi giả lập, qua đó chứng minh hệ thống chịu lỗi (Timeout, Retry, Circuit Breaker, Fallback) mà không phụ thuộc bên thứ ba thật.
- **"Nếu `airline-api` chết thì sao?"** Tìm chuyến và đặt vé vẫn chạy vì flight-service đọc từ `flight_db`; chỉ việc cập nhật lịch bay mới và đổi trạng thái chuyến bị trì hoãn.
- **"Vì sao ghế không nằm ở `airline-api`?"** Ghế là tồn kho của hệ thống bán vé và cần nhất quán với đặt chỗ; hãng chỉ quyết định lịch, giá và trạng thái chuyến.
- **"Vì sao đổi trạng thái chuyến dùng bất đồng bộ?"** Có thể ảnh hưởng hàng trăm đơn; không giữ request chờ; service tạm chết thì sự kiện chờ trong queue.

## 14. Liên quan đến SerpApi (phần mở rộng)

SerpApi hiện chỉ còn là tính năng **"so sánh giá thị trường"**, tắt mặc định, chỉ đọc, hoàn toàn tách khỏi `airline-api` và khỏi luồng đặt vé. **Đừng nối hai thứ này với nhau**: `airline-api` là dữ liệu bán vé, SerpApi chỉ là giá tham khảo. Chi tiết xem `docs/mo-rong-so-sanh-gia-serpapi.md`.
