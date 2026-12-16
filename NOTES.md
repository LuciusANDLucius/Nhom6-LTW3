# Ghi chú đồ án Web 3 – Nhóm 6

## 1. Thông tin chung
- Môn: Lập trình Web 3 (đề gốc ghi "Chuyên đề Lập trình Web 2").
- Đề tài: **Hệ thống đặt vé máy bay** theo kiến trúc Microservices (đã chốt).
- Nhóm: 3 người, thời gian làm: 2 tháng.
- Báo cáo giai đoạn đầu (docx): nộp **ngày mai**. Nội dung: các đối tượng, xếp đối tượng vào service, nghiệp vụ chính của từng service.

## 2. Cách chấm điểm
- Không có thi giữa kỳ. Điểm quá trình lấy từ các buổi báo cáo nhỏ mỗi tuần (báo cáo những gì làm được trong tuần).
- Thi cuối kỳ: báo cáo và đối đáp với thầy (sơ đồ kiến trúc, demo luồng chính và tình huống lỗi, giải thích lý do chọn công nghệ).
- Sản phẩm cuối: hệ thống chạy bằng Docker + báo cáo docx.

## 3. Nguyên tắc làm việc
1. Chỉ dùng các công nghệ có trong file yêu cầu của môn.
2. Viết code như sinh viên tự viết: ngắn gọn, dễ hiểu, dễ báo cáo, không pattern hay abstraction cầu kỳ.
3. Giao diện thiết kế đẹp, tham khảo từ nhiều website khác nhau.

## 4. Phiên bản công nghệ đã chọn
| Thành phần | Phiên bản |
|---|---|
| Java | 17 (LTS) |
| Spring Boot | 3.3.x |
| Spring Cloud | 2023.0.x (Gateway, OpenFeign, Eureka, Resilience4j) |
| Build tool | Maven |
| SQL | MySQL 8 (mỗi service một database) |
| NoSQL | Redis 7 (cache, giữ chỗ có thời hạn, rate limit) |
| Message queue | RabbitMQ 3 |
| JWT | jjwt 0.12.x |
| Frontend | React 18 + Vite (axios, có thể thêm Tailwind CSS) |
| Docker | Docker Compose v2 |

Lưu ý: Spring Boot 3.5 + Spring Cloud 2025.0 cũng khớp nhau nhưng ít tài liệu hơn; chọn 3.3.x và 2023.0.x vì dễ tìm cách sửa lỗi. Nên kiểm tra lại tại start.spring.io khi khởi tạo project.

## 4b. Cấu trúc thư mục và cổng (đã dựng hạ tầng)
- `backend/`: Maven đa module (`com.example`), parent là Spring Boot 3.3.13 + Spring Cloud 2023.0.6. Build: `cd backend && ./mvnw -DskipTests package`.
- `database/`: file SQL, tự chạy khi MySQL khởi động lần đầu. `docker-compose.yml` ở thư mục gốc chạy MySQL, Redis, RabbitMQ (`docker compose up -d`).
### Bảng cổng (đổi ở đâu thì sửa ở đó, rồi cập nhật lại bảng này)
| Thành phần | Cổng | Ghi chú | Nơi cấu hình |
|---|---|---|---|
| eureka-server | 8761 | Dashboard: http://localhost:8761 | `backend/eureka-server/src/main/resources/application.yml` |
| api-gateway | **8900** | Cổng vào duy nhất cho frontend/Postman | `backend/api-gateway/src/main/resources/application.yml` |
| user-service | 8081 | Tài khoản + thông báo | `backend/user-service/src/main/resources/application.yml` |
| flight-service | 8082 | | `backend/flight-service/src/main/resources/application.yml` |
| booking-service | 8083 | | `backend/booking-service/src/main/resources/application.yml` |
| MySQL | **3308** | user `root`, mật khẩu `root` (cổng 3306/3307 trên máy đã bị chiếm) | `docker-compose.yml` |
| Redis | **6380** | cổng 6379 trên máy đã bị chiếm | `docker-compose.yml` |
| RabbitMQ | 5672 | Giao diện quản lý: http://localhost:15672 (guest/guest) | `docker-compose.yml` |

Lưu ý: bên trong container các cổng vẫn là 3306/6379. Khi service chạy ngoài Docker thì kết nối bằng cổng ở bảng trên, ví dụ `jdbc:mysql://localhost:3308/user_db`. Nếu sau này service chạy trong docker-compose thì dùng tên container (`mysql:3306`, `redis:6379`).

### Cách chạy
1. Bật hạ tầng (thư mục gốc):
   ```bash
   docker compose up -d
   ```
   MySQL lần đầu cần khoảng 1 phút để chạy các file trong `database/`. Kiểm tra: `docker ps --filter name=nhom6`.
2. Build toàn bộ backend:
   ```bash
   cd backend && ./mvnw -DskipTests package
   ```
3. Chạy theo thứ tự (mỗi lệnh một terminal): Eureka trước, Gateway sau, rồi các service:
   ```bash
   java -jar eureka-server/target/eureka-server-1.0.0.jar
   java -jar api-gateway/target/api-gateway-1.0.0.jar
   java -jar user-service/target/user-service-1.0.0.jar
   ```
   (các service khác tương tự). Kiểm tra tại http://localhost:8761, các service đã đăng ký sẽ hiện ở đó.
4. Dừng: Ctrl+C từng service, rồi `docker compose down` (thêm `-v` nếu muốn xóa dữ liệu DB và nạp lại file SQL).

### Cần biết
- Cổng 8900 là cổng frontend và Postman gọi vào, không gọi thẳng vào từng service.
- File SQL trong `database/` chỉ chạy lần đầu khi volume MySQL còn trống. Sửa SQL rồi thì chạy `docker compose down -v` trước.
- Nếu máy khác không bị chiếm cổng, có thể trả MySQL về 3306 và Redis về 6379 trong `docker-compose.yml`.
- Khung 4 service đã nối DB (JPA, `ddl-auto: validate`, entity khớp file SQL) và đã chạy thử: gọi `GET http://localhost:8900/api/flights/1` trả về chuyến VN123; id không tồn tại trả 404 với `ErrorResponse`. Mỗi service hiện mới có API `GET /{id}`, chưa có nghiệp vụ.
- Sau khi bật service, Gateway cần khoảng 30-60 giây mới thấy service (cache của Eureka), trong lúc đó gọi sẽ nhận 503.
- Các file `dto/*DTO.java` (id, name) là code có sẵn, hiện chưa dùng.

## 5. Kiến trúc
- `eureka-server`, `api-gateway`: không tính vào số service nghiệp vụ.
- `user-service`: đăng ký, đăng nhập, sinh JWT, phân quyền, quản lý thông báo (nhận sự kiện từ RabbitMQ).
- `flight-service`: chuyến bay, sân bay, ghế; có cache Redis cho tìm chuyến.
- `booking-service`: đặt vé; gọi `flight-service` bằng OpenFeign để kiểm tra và giữ ghế; dùng Circuit Breaker.

| Yêu cầu | Cách đáp ứng |
|---|---|
| JWT | `user-service` sinh token, Gateway kiểm tra |
| Đồng bộ | OpenFeign (booking → flight) |
| Bất đồng bộ | RabbitMQ (booking/flight → user-service xử lý thông báo) |
| Logging & Error Handling | `@ControllerAdvice` + `ErrorResponse` thống nhất |
| Rate Limiting | `RequestRateLimiter` của Gateway + Redis |
| Caching | Redis + `@Cacheable` (tìm chuyến theo tuyến và ngày) |
| Availability & Recovery | Resilience4j (Circuit Breaker, Retry, Fallback) |
| Docker | Dockerfile từng module + docker-compose |

## 6. Điểm cần hỏi giảng viên
- Ý nghĩa các mục tô vàng (Logging, Rate Limiting, Caching, Availability & Recovery, Cloud & Compute). Tạm thời: làm Logging, Rate Limiting, Caching; Resilience4j và Cloud làm thêm nếu còn thời gian.
- Số service nghiệp vụ tối thiểu.
- Chỉ cần Kafka hoặc RabbitMQ, hay cả hai.
- Cloud & Compute có được cộng điểm không.
- Hình thức và thời hạn demo, phản biện cuối kỳ.

## 7. Danh sách kiểm tra
- [ ] Báo cáo giai đoạn đầu (đối tượng, service, nghiệp vụ) – nộp ngày mai
- [ ] Dựng `eureka-server` và `api-gateway`
- [ ] Mỗi service có database riêng và xử lý lỗi thống nhất
- [ ] JWT: đăng nhập, phân quyền, kiểm tra tại Gateway
- [ ] OpenFeign giữa các service
- [ ] RabbitMQ cho luồng thông báo
- [ ] Redis: cache và giữ chỗ có thời hạn
- [ ] Rate limiting tại Gateway
- [ ] Resilience4j (nếu làm)
- [ ] Frontend kết nối qua Gateway
- [ ] Docker Compose chạy toàn bộ hệ thống
- [ ] Chuẩn bị sơ đồ kiến trúc, demo tình huống lỗi và câu trả lời phản biện

---

## 8. Nhật ký công việc

### 24/11/2026
**Đã làm:**
- Đọc và tóm tắt yêu cầu môn học từ file `Web 3 Report Overview.docx`; chốt cách làm việc (mục 1–3).
- Chốt bộ phiên bản công nghệ (mục 4): Java 17, Spring Boot 3.3.13, Spring Cloud 2023.0.6, Maven, MySQL 8, Redis 7, RabbitMQ 3, React 18 + Vite.
- Thiết kế database và tạo 4 file SQL trong `database/` (`user_db`, `flight_db`, `booking_db`, `notification_db`); `flight_db` có dữ liệu mẫu (4 sân bay, 4 chuyến bay, 48 ghế).
- Đề xuất danh sách API cho 4 service và cách thử (Postman, file `.http`, curl); thống nhất thứ tự làm: hạ tầng → khung service → từng API.
- Dựng hạ tầng:
  - `docker-compose.yml` chạy MySQL (cổng 3308), Redis (6380), RabbitMQ (5672/15672); đã kiểm tra 4 database được tạo tự động.
  - Giữ cấu trúc `backend/` có sẵn: thêm parent Spring Boot 3.3.13 và `dependencyManagement` Spring Cloud vào `backend/pom.xml`, thêm Maven wrapper (`mvnw`).
  - `eureka-server` (8761) và `api-gateway` (8900, có route `lb://` cho 4 service và dependency loadbalancer).
- Dựng khung 4 service: nối MySQL bằng JPA, entity khớp file SQL, repository, `GET /{id}`, `ErrorResponse` + `@ControllerAdvice`.
- Chạy thử toàn hệ thống: 4 service đăng ký được vào Eureka, gọi qua Gateway `GET /api/flights/1` trả chuyến VN123 từ MySQL, id không tồn tại trả 404.
- Ghi bảng cổng và cách chạy vào mục 4b.
- Soạn báo cáo tuần 1 (đối tượng, xếp vào service, nghiệp vụ chính): `docs/Bao_cao_tuan_1.docx`. Hạn nộp: 23:59 ngày mai (Google Classroom). Cần điền họ tên thành viên trước khi nộp.

**Sự cố và quyết định:**
- Thư mục `backend/` và `frontend/` đã có sẵn từ sáng; đã chọn giữ cấu trúc cũ, xóa bản `eureka-server/`, `api-gateway/` tạo nhầm ở thư mục gốc.
- Cổng 3306, 3307 và 6379 trên máy bị project khác chiếm nên đổi sang MySQL 3308, Redis 6380.
- start.spring.io không còn cung cấp Spring Boot 3.x, nên viết `pom.xml` thủ công và chỉ lấy Maven wrapper từ đó.

**Chưa làm:**
- Điền tên thành viên vào báo cáo tuần 1 và nộp (hạn 23:59 ngày mai).
- Các API nghiệp vụ: đăng ký/đăng nhập + JWT, tìm chuyến, đặt vé, thông báo.
- OpenFeign, RabbitMQ, Redis cache, giữ chỗ, rate limiting, Resilience4j.
- Frontend (`frontend/` có sẵn khung chưa kiểm tra), Dockerfile cho từng service.
- Hỏi giảng viên các điểm ở mục 6.
- Chưa là git repo, chưa commit.

### 02/12/2026
**Đã làm:**
- `user-service`: mật khẩu băm BCrypt (admin cũ tự được băm lại khi khởi động), thêm `POST /api/users/register`, `/login` trả `{token, user}` cho mọi vai trò, sinh JWT (jjwt, chứa id, email, role), `GET /api/users` trả `UserDTO` (không có password).
- `api-gateway`: `JwtAuthFilter` kiểm tra token. Công khai: login, register, GET chuyến bay và sân bay. Chỉ ADMIN: sửa chuyến bay / sân bay, xem danh sách user. Còn lại cần token. Gateway gắn `X-User-Id`, `X-User-Role` cho service phía sau.
- `booking-service`: `POST /api/bookings` (kèm hành khách), `GET /{id}`, `GET /user/{userId}`. Gọi `flight-service` bằng OpenFeign (kiểm tra chuyến, kiểm tra ghế, đánh dấu ghế BOOKED); lỗi giữa chừng thì trả ghế lại.
- Frontend: `client.js` lưu token và tự gắn `Authorization`; trang đăng nhập admin kiểm tra role.
- `jwt.secret` phải giống nhau ở `user-service` và `api-gateway` (hoặc đặt biến môi trường `JWT_SECRET`).

**Lưu ý:** Feign mặc định không hỗ trợ PATCH nên booking-service thêm `feign-hc5`.
**Chưa làm:** hủy booking, RabbitMQ, Redis, rate limiting, Resilience4j, Dockerfile; chưa khóa ghế chống hai người đặt cùng lúc.

### 02/12/2026 (luồng đặt vé thật)
**Đã làm (backend):**
- `flight-service`: API trả `FlightDTO` có mã sân bay và số ghế trống; thêm `GET /api/flights/search?from=SGN&to=HAN&date=2026-12-05`. Sơ đồ ghế 10 hàng x A-F (60 ghế).
- Redis (flight-service, cổng 6380): cache kết quả tìm chuyến 60 giây (tự xóa khi đổi ghế/chuyến, Redis tắt vẫn chạy); giữ ghế 10 phút bằng khóa `seat-hold:{seatId}` (`POST/DELETE /api/flights/seats/{id}/hold`, 409 nếu người khác đang giữ).
- `booking-service`: đặt vé tính giá phía server (hệ số hạng vé, thuế 25% + 450.000đ/khách, mã giảm 10%, dịch vụ), lưu snapshot chuyến bay; `GET /{id}`, `/code/{code}`, `/user/{id}` (chỉ chủ vé hoặc ADMIN, nếu không trả 403); `PUT /{id}/cancel` (trả ghế); gọi flight-service bằng OpenFeign.
- RabbitMQ: booking gửi `BOOKING_SUCCESS` / `BOOKING_CANCELLED` vào `booking.exchange` -> `notification.queue`; `user-service` nhận và tạo thông báo.
- Gateway: giữ/nhả ghế chỉ cần đăng nhập (không cần ADMIN).

**Đã làm (frontend):** đăng nhập/đăng ký thật ở modal; bắt buộc đăng nhập trước bước thanh toán; sơ đồ ghế thật và giữ ghế khi chọn; đặt vé thật, hiện mã đặt chỗ thật; "Chuyến bay của tôi" (danh sách vé, hủy vé, thông báo) và tra cứu theo mã đặt chỗ; CCCD bắt buộc.

**Giới hạn đã biết:** mỗi lần đặt 1 hành khách; chuyến khứ hồi mới chọn chiều đi; thanh toán là mô phỏng (đặt xong là CONFIRMED); chưa gửi email vé; chương trình điểm Vi Vu Club chưa có; mã khuyến mại chỉ là giảm 10% cố định; lịch bay mẫu chỉ có 10 ngày kể từ lần chạy flight-service.

### 02/12/2026 (dữ liệu chuyến bay thật)
- Luồng tìm chuyến dùng **dữ liệu thật từ Google Flights qua SerpApi**: `FlightSearchService` (flight-service) gọi SerpApi theo tuyến + ngày khi chưa có dữ liệu (hoặc đã quá 6 giờ), chỉ lấy chuyến **bay thẳng** đúng tuyến, lưu vào bảng `flights` (`source = GOOGLE_FLIGHTS`, kèm 60 ghế) nên đặt vé, giữ ghế, hủy vé vẫn chạy bình thường. Lần gọi đầu cho một tuyến + ngày mất khoảng 7 giây, các lần sau lấy từ DB / Redis.
- Bảng `flight_sync_logs` ghi lần gọi gần nhất của mỗi tuyến + ngày (OK / EMPTY / FAILED) để không gọi lặp lại và tiết kiệm lượt API; lần lỗi thử lại sau 10 phút.
- Dự phòng: SerpApi lỗi hoặc hết lượt thì sinh 3 chuyến mẫu `VV10x` (`source = SAMPLE`); có chuyến thật thì chuyến mẫu bị ẩn. Tắt hẳn việc gọi API bằng biến môi trường `SERPAPI_ENABLED=false`.
- Khóa SerpApi đặt bằng biến môi trường `SERPAPI_API_KEY` (hiện vẫn còn giá trị mặc định ghi cứng trong `application.yml`, nên bỏ đi và đổi khóa trước khi đẩy lên GitHub).
- Giao diện hiện hãng bay thật và nhãn "Dữ liệu chuyến bay thực tế từ Google Flights"; thanh chọn ngày chỉ hiện giá thật của ngày đang chọn.

### 03/12/2026 (theo góp ý buổi báo cáo 2: dữ liệu theo kịch bản)
- **Tắt SerpApi mặc định** (`serpapi.enabled: ${SERPAPI_ENABLED:false}`): luồng tìm chuyến chỉ dùng dữ liệu nhóm dựng; bật lại bằng `SERPAPI_ENABLED=true`, nút đồng bộ ở trang admin vẫn dùng được.
- **Bộ dữ liệu kịch bản "hôm nay + n"** (`DataInitializer`): lịch bay thường VV101–VV124 (14 ngày) và 5 chuyến kịch bản SGN → HAN: VV901 còn 1 ghế, VV902 sắp bay sau ~2 giờ, VV903 trễ, VV904 bị hủy, VV905 hết ghế thương gia. Chi tiết: `docs/du-lieu-kich-ban.md`.
- Bỏ chuyến bay ghi cứng ngày đã qua trong `database/02_flight_db.sql`; thêm cột `flights.source`.
- **Hạng vé khớp hạng ghế**: Thương gia ngồi hàng 1–2 (BUSINESS), hạng khác hàng 3–10 (ECONOMY); booking-service kiểm tra, sơ đồ ghế chỉ cho chọn đúng khu, tự xếp ghế đúng hạng.
- API chuyến bay trả thêm `availableBusinessSeats`, `availableEconomySeats`; giao diện hiện "Hết chỗ" theo từng hạng, nhãn "Trễ giờ" / "Chuyến bị hủy", ẩn chuyến đã cất cánh.

### 06/12/2026 (bỏ SerpApi khỏi luồng chính, SerpApi thành tính năng mở rộng)
- **Gỡ hẳn SerpApi khỏi luồng tìm chuyến**: xóa `GoogleFlightsSyncService`, `FlightSearchService`, `FlightSyncLog`, DTO Google, endpoint `/sync-google-flights`, thanh "Đồng bộ Google Flights" ở trang admin, nhãn nguồn dữ liệu ở giao diện; bỏ cấu hình và khóa API khỏi `application.yml`; xóa bảng `flight_sync_logs`. Tìm chuyến chỉ đọc `flight_db` (cache Redis 60 giây).
- **Tính năng mở rộng "so sánh giá thị trường"** (`flight-service/.../pricecompare/`): chỉ đọc, tắt mặc định (`PRICE_COMPARE_ENABLED`), khóa từ biến môi trường `SERPAPI_API_KEY`, cache Redis 6 giờ, hạn mức 20 lượt gọi ngoài mỗi ngày, mọi lỗi trả `available=false`. API: `GET /api/price-compare/status` (công khai) và `GET /api/price-compare?from&to&date` (cần đăng nhập); giao diện có khối "So sánh giá thị trường" tự ẩn khi tắt. Chi tiết: `docs/mo-rong-so-sanh-gia-serpapi.md`.
- Hướng dẫn tự viết API giả `airline-api` làm nguồn dữ liệu chính (hợp đồng API, phân chia dữ liệu với flight-service, kéo dữ liệu, chịu lỗi, lỗi hay gặp): `docs/huong-dan-airline-api-gia.md`.
- Lưu ý kỹ thuật: build Maven **phải `clean`** sau khi xóa file nguồn (không thì class cũ vẫn nằm trong jar); build của CRA **không bắt lỗi biến chưa khai báo**, nên kiểm bằng `npx eslint` với luật `no-undef`.

### 06/12/2026 (airline-api: API giả của hãng bay làm nguồn dữ liệu chính)
- **Module mới `airline-api`** (cổng 8084, không database): sinh lịch bay **tất định** theo (số hiệu, ngày), chuyến kịch bản VV902/VV903/VV904, đổi trạng thái chuyến (hoãn/hủy/khôi phục), giả lập sự cố (độ trễ, lỗi 503) qua `/v1/admin/chaos`; endpoint admin cần header `X-Internal-Key` (biến `AIRLINE_API_INTERNAL_KEY` trong `backend/.env`); không đi qua Gateway. Script chạy: `backend/run-airline-api.sh`.
- **flight-service kéo dữ liệu** (`FlightDataProvider`, `RestFlightDataProvider`, `SampleFlightDataProvider`, `FlightSyncService`): kéo 14 ngày tới lúc khởi động và mỗi 15 phút, upsert theo `externalId` (không trùng, không xóa chuyến, không đụng ghế chuyến cũ). Ghế kịch bản (VV901 còn 1 ghế, VV905 hết thương gia) do flight-service áp (`ScenarioSeatRules`). `DataInitializer` chỉ còn tạo sân bay rồi đồng bộ.
- **Chịu lỗi bằng Resilience4j**: timeout 1s/3s, retry 2 lần (chỉ GET), circuit breaker; airline-api lỗi thì giữ dữ liệu cũ, DB trống thì dùng dữ liệu mẫu dự phòng. `POST /api/flights/sync` (ADMIN) và `GET /api/flights/sync/status`; trang admin có nút "Đồng bộ từ hãng bay".
- Đã test đủ: tất định, đầu vào, quyền, đổi trạng thái lan sang flight-service, chậm (timeout), lỗi liên tục (mạch mở/đóng/half-open), airline-api tắt, DB trống + airline-api tắt (dự phòng), hãng sống lại (cập nhật đè không trùng). Chi tiết: `docs/huong-dan-airline-api-gia.md`.
- Lưu ý: cấu hình `circuitBreakerAspectOrder` không có hiệu lực (Retry mặc định bao ngoài CircuitBreaker nên mỗi lần thử lại tính là một lần gọi).
- Thêm `external_id` vào bảng `flights` (Hibernate `ddl-auto: update` tự thêm cột).

### 08/12/2026 (nâng cấp `airline-api` thành admin hãng bay + sự kiện RabbitMQ hủy/hoãn chuyến)
- **Giai đoạn 1 (`airline-api` admin chuyến bay, lưu bộ nhớ overlay)**:
  - Thêm `GET /v1/admin/flights?date=&status=&from=&to=`, `POST /v1/admin/flights` (tạo chuyến mới có `flightId = {số hiệu}-{ngày}`, kiểm tra đầu vào & không trùng), `PUT /v1/admin/flights/{số hiệu}?date=` (sửa giờ & giá, chặn nếu `CANCELLED` hoặc đã cất cánh), `GET /v1/admin/audit` (`AuditLogService`, tối đa 200 dòng).
  - Các endpoint công khai (`/v1/flights`, `/v1/flights/{số hiệu}`) trả cả chuyến admin tạo/sửa; đã nghiệm thu đồng bộ sang `flight-service` tạo đủ 60 ghế và đồng bộ lần 2 không trùng.
- **Giai đoạn 2 (sự kiện RabbitMQ bất đồng bộ)**:
  - `airline-api`: thêm `spring-boot-starter-amqp`, `airline.exchange` (topic), phát `flight.status.changed` kèm `eventId` (UUID); RabbitMQ lỗi vẫn lưu thao tác và trả cảnh báo `warning`.
  - `flight-service`: nhận `flight.status.changed` từ `flight.status.queue` (idempotent theo `eventId`), cập nhật trạng thái/giờ bay (không đụng ghế), xóa cache Redis, rồi phát `flight.cancelled` / `flight.delayed` sang `flight.exchange`. Giữ nguyên đồng bộ định kỳ 15 phút làm dự phòng.
  - `booking-service`: thêm `refundAmount`, `cancelReason` vào `Booking` (`status` mở rộng `VARCHAR(30)`), nghe `booking.flight.events.queue` (có DLQ `booking.flight.events.dlq`). Khi `flight.cancelled`: đổi từng đơn `CONFIRMED` → `CANCELLED_BY_AIRLINE`, hoàn 100%, gửi `FLIGHT_CANCELLED` sang `booking.exchange` cho `user-service`. Khi `flight.delayed`: giữ `CONFIRMED`, gửi `FLIGHT_DELAYED`. Xử lý lỗi cô lập từng đơn, thử lại tối đa 3 lần rồi đưa DLQ.
  - Đã nghiệm thu đủ 5 kịch bản (hủy 2 booking, trùng `eventId`, tắt RabbitMQ + sync dự phòng, tắt `booking-service` rồi bật lại, hoãn chuyến). Chi tiết & sơ đồ Mermaid: `docs/kich-ban-hang-huy-chuyen.md`.
- **Frontend**: tách nhỏ các file lớn (`FlightSearchPage`, `TravelInspirationSection`, `StepServices`, `MyBookingsModal`, `FlightsPage`, `translations`), tách `/admin` thành route riêng kèm `adminToken` tách biệt, bổ sung tab `Đơn đặt vé` (`GET /api/bookings` chỉ ADMIN) và `Người dùng`.
