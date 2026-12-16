# Hướng dẫn chạy hệ thống và tự test

Mọi lệnh chạy từ thư mục gốc dự án `Web3_nhom6_3`. Cần cài sẵn: Docker (hoặc Colima), Java 17, Node 18+.

## 1. Chạy hệ thống (6 bước)

### Bước 1. Bật hạ tầng (MySQL, Redis, RabbitMQ)
```bash
docker compose up -d
docker ps --filter name=nhom6
```
Phải thấy 3 container `nhom6-mysql` (healthy), `nhom6-redis`, `nhom6-rabbitmq`. MySQL lần đầu mất khoảng 1 phút.

### Bước 2. Build backend
```bash
cd backend
./mvnw -DskipTests clean package
```
Luôn dùng `clean` (nếu không, file `.class` cũ của code đã xóa vẫn nằm trong jar và gây lỗi khởi động).

### Bước 3. Chạy 6 service (mỗi lệnh một terminal, **đúng thứ tự**)
Lần đầu: tạo file cấu hình cục bộ `backend/.env` (đã nằm trong .gitignore):
```bash
cd backend
cp .env.example .env
# mở .env và điền AIRLINE_API_INTERNAL_KEY (một chuỗi bất kỳ, ví dụ lấy từ: openssl rand -hex 16)
```
Rồi chạy:
```bash
java -jar eureka-server/target/eureka-server-1.0.0.jar
java -jar api-gateway/target/api-gateway-1.0.0.jar
java -jar user-service/target/user-service-1.0.0.jar
./run-airline-api.sh        # API giả của hãng bay (cổng 8084), chạy TRƯỚC flight-service
./run-flight-service.sh     # nạp backend/.env; kéo lịch bay từ airline-api
java -jar booking-service/target/booking-service-1.0.0.jar
```
- Flight-service **kéo lịch bay từ airline-api** lúc khởi động (14 ngày tới). Lần đầu DB trống thì tạo khoảng 340 chuyến và 20.000 ghế, mất **khoảng 1–2 phút**. Đợi dòng log `Đồng bộ lịch bay [AIRLINE_API]` rồi hãy test.
- Quên bật airline-api cũng không sao: flight-service tự dùng dữ liệu mẫu dự phòng (log ghi "dùng dữ liệu mẫu dự phòng"), khi airline-api bật lên thì bấm "Đồng bộ từ hãng bay" ở trang admin.
- Gateway cần **30–60 giây** để thấy các service (cache của Eureka). Trong lúc đó gọi sẽ nhận 503.

### Bước 4. Kiểm tra các service đã sẵn sàng
Mở http://localhost:8761: phải thấy 5 dòng `API-GATEWAY`, `USER-SERVICE`, `AIRLINE-API`, `FLIGHT-SERVICE`, `BOOKING-SERVICE` ở trạng thái UP.

Hoặc kiểm nhanh bằng lệnh (đổi ngày cho đúng "hôm nay + 3"):
```bash
curl "http://localhost:8900/api/flights/search?from=SGN&to=HAN&date=$(date -v+3d +%F)"
```
(Trên Linux dùng `date -d '+3 days' +%F`.) Phải trả danh sách có `VV101`, `VV901`, `VV903`...

### Bước 5. Chạy frontend (terminal riêng)
```bash
cd frontend
npm ci          # chỉ cần lần đầu, hoặc khi thư mục node_modules bị mất
npm start
```
Mở http://localhost:3000.

### Bước 6. Các địa chỉ cần nhớ
| Thành phần | Địa chỉ |
|---|---|
| Giao diện khách | http://localhost:3000 |
| Trang quản trị | Trên trang chủ: **Đăng nhập → "Đăng nhập dành cho Quản trị viên"** |
| Gateway (mọi API) | http://localhost:8900/api/... |
| Eureka | http://localhost:8761 |
| RabbitMQ (xem hàng đợi) | http://localhost:15672, tài khoản `guest` / `guest` |
| MySQL | `localhost:3308`, `root` / `root` |
| airline-api (nội bộ, KHÔNG qua Gateway) | http://localhost:8084/v1/flights?... |

Tài khoản mẫu: **admin** `admin@flight.com` / `admin123`. Tài khoản khách tự đăng ký ở modal Đăng nhập → Đăng ký (mật khẩu từ 6 ký tự).

## 2. Cách test luồng chính (từ giao diện)

Trên trang chủ ô tìm chuyến mặc định là **SGN → HAN, ngày = hôm nay + 3**.

1. **Đăng ký:** Đăng nhập → tab Đăng ký → nhập họ tên, email, mật khẩu.
2. **Tìm chuyến:** bấm "Tìm chuyến bay". Phải thấy các chuyến `VV101`, `VV901`, `VV102`, `VV903`, `VV904`, `VV103`, `VV905`.
3. **Chọn giá:** bấm vào ô giá của một hạng (ví dụ *Tiết kiệm* của VV101) rồi **Đi tiếp**.
4. **Hành khách:** điền họ, tên, ngày sinh, số điện thoại, **CCCD (bắt buộc)**, tick đồng ý điều khoản → **Đi tiếp**.
5. **Dịch vụ:** bấm "Chọn chỗ ngồi yêu thích" → chọn một ghế (ghế xám là đã có người) → **Xác nhận** → **Đi tiếp**. Không chọn ghế thì hệ thống tự xếp ghế đúng hạng.
6. **Thanh toán:** **Thanh toán ngay**. Phải hiện "Đặt vé thành công" cùng mã đặt chỗ dạng `BKxxxxxx`.
7. **Xem vé:** về trang chủ → **Chuyến bay của tôi**: thấy vé, và mục "Thông báo gần đây".
8. **Hủy vé:** bấm **Hủy vé** → xác nhận. Vé chuyển "Đã hủy", có thêm thông báo hủy, ghế trống lại.

## 3. Cách test các kịch bản dựng sẵn

| Kịch bản | Chuyến | Cách thử | Kết quả đúng |
|---|---|---|---|
| **Tranh chấp ghế** | VV901 (còn đúng 1 ghế **10F**) | Dùng **hai cửa sổ** (một thường, một ẩn danh) với hai tài khoản khác nhau. Cả hai tìm chuyến, chọn VV901 hạng Tiết kiệm, mở sơ đồ ghế. Người A bấm ghế **10F** trước, rồi người B bấm **10F** | B nhận thông báo đỏ "Ghế 10F đang được người khác giữ"; sơ đồ ghế của B được làm mới |
| Hết ghế thương gia | VV905 và VV901 | Nhìn ô *Thương gia* | Hiện "Hết chỗ"; các hạng khác vẫn chọn được |
| Chuyến trễ | VV903 | Nhìn cột giờ bay | Nhãn vàng "Trễ giờ", vẫn đặt được |
| Chuyến bị hủy | VV904 | Nhìn các ô giá | Tất cả "Đã hủy", không chọn được |
| Hạng vé khớp hạng ghế | Bất kỳ | Chọn hạng *Thương gia*, mở sơ đồ ghế | Chỉ chọn được hàng 1–2; hạng khác chỉ chọn được hàng 3–10 |
| Chuyến sắp bay | VV902 | Đặt **ngày = hôm nay** | Thấy chuyến VV902 bay sau khoảng 2 giờ |

> Dùng **cửa sổ ẩn danh** cho người thứ hai vì phiên đăng nhập lưu trong `localStorage` dùng chung giữa các tab của cùng một trình duyệt.

## 4. Cách test bằng dòng lệnh (không cần giao diện)

```bash
G=http://localhost:8900/api; J='Content-Type: application/json'; D=$(date -v+3d +%F)

# Đăng ký và đăng nhập, lấy token
curl -s -X POST $G/users/register -H "$J" -d '{"email":"a@t.com","password":"123456","fullName":"A"}'
T=$(curl -s -X POST $G/users/login -H "$J" -d '{"email":"a@t.com","password":"123456"}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])')

# Tìm chuyến
curl -s "$G/flights/search?from=SGN&to=HAN&date=$D"

# Quyền: không token thì 401
curl -s -w '\n[%{http_code}]\n' $G/bookings/user/1

# Xem thông báo (cần token)
curl -s $G/notifications/user/<id> -H "Authorization: Bearer $T"
```

## 4b. Test nguồn dữ liệu airline-api và khả năng chịu lỗi

Dùng `./run-airline-api.sh` và `./run-flight-service.sh` (đã nạp `backend/.env`). Trong terminal mới:
```bash
cd backend && set -a; . ./.env; set +a
A=http://localhost:8084; G=http://localhost:8900/api; J='Content-Type: application/json'; D=$(date -v+5d +%F)
```
| Việc | Lệnh | Kết quả đúng |
|---|---|---|
| Dữ liệu tất định | `curl "$A/v1/flights?from=SGN&to=HAN&date=$D"` hai lần | Giống hệt nhau |
| Hãng hoãn chuyến | `curl -X POST "$A/v1/admin/flights/VV101/status?date=$D" -H "$J" -H "X-Internal-Key: $AIRLINE_API_INTERNAL_KEY" -d '{"status":"DELAYED","reason":"Sự cố","newDepartureTime":"'$D'T09:00:00"}'` | Trả chuyến DELAYED. Vào trang admin → Chuyến bay → "Đồng bộ từ hãng bay": giao diện khách thấy chuyến VV101 ngày đó trễ giờ |
| Chậm | `curl -X POST $A/v1/admin/chaos -H "$J" -H "X-Internal-Key: $AIRLINE_API_INTERNAL_KEY" -d '{"enabled":true,"latencyMs":5000,"errorRate":0}'` rồi bấm đồng bộ ở admin | Mất khoảng 6–7 giây, báo "giữ nguyên dữ liệu cũ"; tìm chuyến vẫn nhanh |
| Lỗi liên tục | cùng lệnh với `"latencyMs":0,"errorRate":1`, bấm đồng bộ 3 lần | Thanh đồng bộ báo mạch **OPEN**; các lần sau trả lời ngay |
| Tự phục hồi | tắt chaos (`"enabled":false`), đợi 30 giây, bấm đồng bộ 2 lần | Mạch về **CLOSED** |
| Tắt airline-api | Ctrl+C terminal airline-api | Tìm chuyến, đặt vé vẫn chạy bằng dữ liệu cũ |

Xem trạng thái đồng bộ: `curl $G/flights/sync/status` (mạch và kết quả lần gần nhất).

## 5. Chức năng mở rộng "so sánh giá" (SerpApi)

**Mặc định tắt**, khối không hiện trên giao diện. Muốn thử: dừng flight-service rồi chạy lại với hai biến môi trường (dùng **khóa mới** của bạn):
```bash
PRICE_COMPARE_ENABLED=true SERPAPI_API_KEY=<khóa mới> java -jar flight-service/target/flight-service-1.0.0.jar
```
Trên trang kết quả sẽ có khối "So sánh giá thị trường" (cần đăng nhập). **Chọn ngày cách hôm nay khoảng 6 ngày trở lên**, vì các ngày gần Google Flights thường không có dữ liệu. Chi tiết: `docs/mo-rong-so-sanh-gia-serpapi.md`.

## 6. Làm mới dữ liệu / dừng hệ thống

**Dựng lại dữ liệu sạch** (xóa hết vé, chuyến, ghế; flight-service tự sinh lại khi chạy):
```bash
docker exec nhom6-mysql mysql -uroot -proot -e "DELETE FROM booking_db.passengers; DELETE FROM booking_db.bookings; DELETE FROM user_db.notifications; DELETE FROM flight_db.seats; DELETE FROM flight_db.flights;"
docker exec nhom6-redis redis-cli flushdb
```
Rồi chạy lại flight-service (đợi khoảng 1–2 phút).

**Chỉ trả ghế và vé** (giữ nguyên chuyến, ví dụ sau khi thử tranh chấp ghế): xóa vé và đặt lại ghế `VV901`:
```bash
docker exec nhom6-mysql mysql -uroot -proot -e "DELETE FROM booking_db.passengers; DELETE FROM booking_db.bookings; UPDATE flight_db.seats s JOIN flight_db.flights f ON f.id=s.flight_id SET s.status='AVAILABLE' WHERE f.flight_number='VV901' AND s.seat_number='10F';"
docker exec nhom6-redis redis-cli flushdb
```

**Dừng:**
```bash
pkill -f "1.0.0.jar"        # dừng 5 service backend (hoặc Ctrl+C từng terminal)
docker compose down          # dừng hạ tầng (thêm -v nếu muốn xóa cả dữ liệu MySQL)
```

## 7. Lỗi thường gặp

| Hiện tượng | Nguyên nhân và cách xử lý |
|---|---|
| Gọi API nhận **503** ngay sau khi bật | Gateway chưa thấy service; đợi 30–60 giây |
| Trang kết quả trống, hoặc thiếu chuyến | flight-service còn đang sinh dữ liệu; xem log, đợi dòng `Chuyến kịch bản VV905` |
| flight-service không khởi động, báo lỗi bean `googleFlightsSyncService` | Jar cũ: chạy lại `./mvnw -DskipTests clean package` |
| flight-service báo **Port 8082 was already in use** | Bản flight-service cũ vẫn đang chạy: `pkill -f flight-service-1.0.0.jar` rồi chạy lại |
| Tìm chuyến ra dữ liệu mẫu (nguồn `SCENARIO`) thay vì `AIRLINE_API` | airline-api chưa bật lúc flight-service khởi động: bật airline-api rồi bấm "Đồng bộ từ hãng bay" ở trang admin |
| airline-api báo 403 ở `/v1/admin/...` | Chưa đặt `AIRLINE_API_INTERNAL_KEY` trong `backend/.env` (hoặc quên nạp `.env`) |
| Đồng bộ báo mạch **OPEN** | airline-api đang lỗi/chậm; sửa xong đợi 30 giây rồi đồng bộ lại |
| Báo lỗi kết nối MySQL / Redis / RabbitMQ | Container chưa chạy: `docker compose up -d` (nếu máy khởi động lại thì container có thể đã dừng) |
| Frontend báo `Module not found: Can't resolve 'react'` | Thư mục `node_modules` bị mất: `cd frontend && npm ci` |
| Cổng 3308 / 6380 đã bị chiếm | Đổi cổng ở `docker-compose.yml` và ở `application.yml` của từng service |
| Đăng nhập báo "Không kết nối được máy chủ" | Gateway (8900) chưa chạy |
| Nhận **401** khi đặt vé | Token hết hạn (1 ngày) hoặc chưa đăng nhập: đăng xuất rồi đăng nhập lại |
| Ghế đang "bị giữ" mà không ai dùng | Khóa giữ ghế tự hết sau 10 phút; hoặc `redis-cli flushdb` |

## 8. Những phần chưa làm (đừng test, sẽ thấy chưa đúng)

Các mục sau thuộc góp ý buổi 2 và chưa được triển khai, nên kết quả hiện tại **chưa đúng như thầy yêu cầu**:
- **Hết giờ giữ ghế:** hiện hết hạn giữ ghế mà ghế vẫn chưa ai lấy thì vẫn đặt được (booking giữ lại ghế từ đầu).
- **Tranh chấp ghế ở bước chốt:** còn một cửa sổ race rất hẹp khi chốt `BOOKED`.
- **Thanh toán thất bại:** thanh toán luôn thành công (chưa có đối tượng Payment, chưa có thẻ thử nghiệm bị từ chối).
- **Hủy vé:** chưa có phí hủy và hoàn tiền theo mốc giờ, chưa chặn hủy sát giờ bay (VV902), chuyến bị hãng hủy chưa tự hủy vé.
- **Đồng hồ đếm ngược giữ ghế** và nhiều hành khách mỗi lần đặt.

Danh sách đầy đủ: `TODO.md`.
