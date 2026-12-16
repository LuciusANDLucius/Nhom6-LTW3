# Việc chưa làm (ghi ngày 02/12/2026, cập nhật 03/12)

> Góp ý buổi báo cáo 2 và kế hoạch xử lý: xem phần "Góp ý buổi 2" cuối file.

Trạng thái hiện tại: luồng chính chạy thật từ đầu đến cuối (đăng ký/đăng nhập → tìm chuyến từ Google Flights → chọn ghế (giữ ghế Redis) → đặt vé → xem lịch sử → hủy vé → thông báo RabbitMQ). Chi tiết đã làm xem `NOTES.md`. **Chưa commit gì**, nhiều file đang thay đổi.

Ưu tiên: 🔴 nên làm trước / 🟡 vừa / 🟢 để sau.

## 1. Bảo mật (làm trước khi đẩy lên GitHub)
- [x] Đã bỏ khóa SerpApi khỏi `application.yml` (06/12).
- [ ] 🔴 **Đổi khóa SerpApi mới** trên trang tài khoản SerpApi (khóa cũ vẫn nằm trong lịch sử git); nếu repo đã đẩy lên GitHub thì cần xóa khỏi lịch sử.
- [ ] 🔴 `jwt.secret` mặc định ghi cứng ở `user-service` và `api-gateway` (phải giống nhau): chuyển sang biến môi trường `JWT_SECRET`.
- [ ] 🔴 **`/api/notifications/user/{id}` chưa kiểm tra chủ**: ai đăng nhập cũng xem được thông báo của người khác; `POST /api/notifications` ai đăng nhập cũng tạo được. Cần kiểm tra `X-User-Id` giống như đã làm ở booking-service.
- [ ] 🟡 Tài khoản admin mẫu `admin@flight.com / admin123` và MySQL `root/root`: đổi trước khi demo công khai.
- [ ] 🟡 Thiếu header `X-User-Id` (gọi thẳng vào service, không qua Gateway) đang trả 500, nên trả 401.
- [ ] 🟡 Hạn token 1 ngày: frontend chưa tự đăng xuất khi token hết hạn (chỉ báo lỗi ở bước đặt vé).
- [x] 🟡 Admin và khách dùng chung khóa `token` trong localStorage: đã tách `adminToken` riêng cho `/admin` (08/12).

## 2. Yêu cầu của môn học còn thiếu
- [ ] 🔴 **Rate limiting** ở Gateway (`RequestRateLimiter` + Redis).
- [ ] 🔴 **Resilience4j** (Circuit Breaker, Retry, Fallback) cho booking → flight-service. Hiện chỉ mới có xử lý lỗi Feign trả 503.
- [ ] 🔴 **Dockerfile cho từng module** và `docker-compose` chạy cả hệ thống (hiện compose chỉ chạy MySQL, Redis, RabbitMQ).
- [x] 🟡 RabbitMQ chiều `airline-api` → `flight-service` → `booking-service` → `user-service`: thông báo `FLIGHT_DELAYED` / `FLIGHT_CANCELLED` & hủy hàng loạt hoàn 100% (08/12).
- [ ] 🟡 Hỏi giảng viên các điểm ở mục 6 trong `NOTES.md` (số service tối thiểu, Kafka hay RabbitMQ, Cloud & Compute...).
- [ ] 🟡 Chuẩn bị báo cáo/đối đáp: sơ đồ kiến trúc, demo tình huống lỗi (tắt Redis → vẫn tìm chuyến được; tắt flight-service → booking trả 503; SerpApi lỗi → chuyến mẫu dự phòng), giải thích lý do chọn công nghệ.
- [ ] 🟢 Cập nhật checklist mục 7 trong `NOTES.md` (nhiều mục đã xong).
- [ ] 🟢 Chưa có test tự động nào.

## 3. Nghiệp vụ đặt vé
- [ ] 🔴 **Đặt nhiều hành khách**: hiện mỗi lần chỉ 1 người (form 1 người, 1 ghế). Cần form cho từng hành khách và chọn ghế cho từng người; trẻ em / em bé.
- [ ] 🔴 **Khứ hồi**: giao diện ghi "khứ hồi" nhưng mới chọn chiều đi; cần chọn chuyến về và đặt cả hai chiều.
- [ ] 🟡 **Thanh toán**: hiện chỉ mô phỏng (đặt xong là `CONFIRMED`). Nên có `PENDING` → thanh toán → `CONFIRMED`, và tự hủy nếu quá hạn giữ chỗ.
- [ ] 🟡 Hiển thị **đếm ngược 10 phút giữ ghế**; xử lý khi ghế hết hạn giữ.
- [ ] 🟡 Hoàn tiền / chính sách khi hủy vé.
- [ ] 🟡 Đánh dấu thông báo đã đọc ở giao diện (API `PUT /notifications/{id}/read` đã có).
- [x] 🟡 Trang quản trị: danh sách tất cả booking cho admin (`GET /api/bookings`, tab Đơn đặt vé & Người dùng, 08/12).
- [x] Hạng vé khớp hạng ghế (làm ngày 03/12).
- [ ] 🟡 Mã khuyến mại chỉ giảm 10% cố định, chưa kiểm tra mã thật.
- [ ] 🟢 Gửi email vé điện tử (hiện chỉ lưu email liên hệ).
- [ ] 🟢 Online Check-in thật (hiện chỉ là tra cứu theo mã đặt chỗ).
- [ ] 🟢 Chương trình điểm **Vi Vu Club** chưa có thật: banner "tích điểm", thanh toán "Đổi điểm ViPoint", ô "mã hội viên".
- [ ] 🟢 Giờ tạo đơn (`createdAt`) do MySQL đặt theo UTC; phản hồi lúc tạo đơn trả `null`.

## 4. Dữ liệu chuyến bay (SerpApi)
- [x] SerpApi đã tắt mặc định, luồng chính dùng dữ liệu kịch bản (03/12).
- [ ] 🟢 **Giới hạn lượt gọi API** (khi bật SerpApi): mỗi tuyến + ngày chưa có dữ liệu tốn 1 lượt. Trước buổi demo nên tìm sẵn các tuyến/ngày cần dùng để lưu vào DB. Có thể thêm giới hạn tổng số lượt gọi mỗi ngày.
- [ ] 🟡 Mỗi tuyến/ngày có thể ~60 chuyến: thêm lọc/sắp xếp (giờ, giá, hãng) hoặc phân trang.
- [ ] 🟡 Giao diện mang thương hiệu "Vi Vu Air" nhưng chuyến là của hãng thật (Vietjet, Vietnam Airlines...): cân nhắc cách trình bày cho hợp lý.
- [ ] 🟡 Kiểm tra lại **trang admin** (Chuyến bay, Sân bay, Sơ đồ ghế, Tổng quan) sau khi API chuyến bay đổi sang `FlightDTO` và sau khi gỡ nút đồng bộ.
- [x] Đã dọn dữ liệu cũ và thay bằng bộ dữ liệu kịch bản (03/12).
- [ ] 🟢 Sân bay mới tạo từ SerpApi có `city` = tên dài của sân bay; nên chuẩn hóa tên thành phố.

## 5. Giao diện frontend
- [ ] 🟡 Chưa thử nhánh **chưa đăng nhập ở bước 3** (banner → đăng nhập → tiếp tục) trên trình duyệt.
- [ ] 🟡 Giá hiển thị chưa thống nhất: ô giá `690.000₫` nhưng khối bên phải và thanh dưới `690,000 VND` (hàm `formatPrice` theo ngôn ngữ).
- [ ] 🟡 Đổi **emoji sang icon SVG** cho 8 ô dịch vụ nhanh (hiện dùng ảnh PNG của Vietjet, ảnh SkyJoy còn nguyên chữ) và các emoji ở bước hành khách/thanh toán.
- [ ] 🟡 Còn giống Vietjet: ảnh banner, tông đỏ–vàng. Gợi ý đổi bảng màu xanh biển + cam (sửa ở `tailwind.config.js`).
- [ ] 🟢 **Xóa code chết** `frontend/src/pages/customer/booking/FlightSearchResults.jsx` (không được import ở đâu).
- [ ] 🟢 Đổi tên nội bộ còn dấu vết Vietjet/SkyJoy: `VietjetHomePage.jsx`, `vietjetData.js`, class `vj-skyjoy-gradient`, role `SKYJOY_MEMBER`, mã `skyjoyId`.
- [x] 🟢 **Chia nhỏ file quá lớn**: đã tách `FlightSearchPage.jsx`, `TravelInspirationSection.jsx`, `StepServices.jsx`, `MyBookingsModal.jsx`, `FlightsPage.js`, `translations.js` (08/12).
- [ ] 🟢 `NOTES.md` ghi React + Vite nhưng thực tế đang dùng Create React App.

## 6. Việc dọn dẹp / git
- [ ] 🔴 **Commit** các thay đổi (đang ở nhánh `NghiaHuynh`, tên nhánh theo quy ước `feat/...`, không chứa chữ "claude").
- [ ] 🟡 Kiểm tra `.gitignore` trước khi commit (`target/`, `node_modules/`, `build/`, `.DS_Store`); thư mục `docs/` đang có 2 file ảnh lạ chưa theo dõi.
- [ ] 🟢 `.claude/launch.json` (cấu hình chạy frontend) chưa được thêm vào git, tùy bạn giữ hay xóa.

## Cách chạy lại hệ thống
```bash
docker compose up -d                                   # MySQL :3308, Redis :6380, RabbitMQ :5672
cd backend && ./mvnw -DskipTests package
# mỗi lệnh một terminal, theo thứ tự: eureka-server, api-gateway, user-service, flight-service, booking-service
java -jar eureka-server/target/eureka-server-1.0.0.jar
cd ../frontend && npm start                            # http://localhost:3000
```
Gateway cần khoảng 30–60 giây mới thấy service sau khi bật (cache của Eureka).

## Góp ý buổi 2 (03/12/2026)
- [x] Ý 2: tắt SerpApi mặc định, dữ liệu kịch bản "hôm nay + n" (`docs/du-lieu-kich-ban.md`).
- [ ] 🔴 Ý 3: **tranh chấp ghế** — chốt ghế chỉ khi đang giữ ghế + `UPDATE ... WHERE status='AVAILABLE'` (hiện `updateSeatStatus` ghi BOOKED không kiểm tra).
- [ ] 🔴 Ý 3: **hết thời gian giữ ghế** — booking không được giữ ghế lại từ đầu; hết hạn thì báo lỗi.
- [ ] 🔴 Ý 3: **thanh toán thất bại** — bảng Payment, trạng thái PENDING_PAYMENT / CONFIRMED / PAYMENT_FAILED, thẻ thử nghiệm bị từ chối, nhả ghế.
- [ ] 🔴 Ý 3: **hủy vé** — không cho hủy trong 3 giờ trước giờ bay (dùng VV902), hoàn tiền theo mốc giờ, trả ghế qua RabbitMQ có thử lại (hiện lỗi trả ghế bị nuốt).
- [ ] 🔴 Ý 3: phân quyền `GET /api/users/{id}` và thông báo; kiểm tra đầu vào phía server.
- [ ] 🟡 Ý 4: đồng hồ đếm ngược giữ ghế, màn hình thanh toán lỗi, xử lý 401/403/503, kiểm tra CCCD/email/SĐT.
- [ ] 🟡 Ý 5: Resilience4j + bảng "service X chết thì sao", bảng sở hữu dữ liệu, lý do đồng bộ/bất đồng bộ.
- [ ] 🟡 Ý 1: ERD, bảng thuộc tính chọn/bỏ, danh sách quy tắc nghiệp vụ BR1, BR2...
- [ ] 🟡 Ý 6: sơ đồ kiến trúc, Postman collection (có ca lỗi), ảnh giao diện, bảng kết quả kịch bản.

## Nguồn dữ liệu (06/12/2026)
- [x] Gỡ SerpApi khỏi luồng chính; SerpApi thành tính năng mở rộng tắt mặc định (`docs/mo-rong-so-sanh-gia-serpapi.md`).
- [x] `airline-api` làm nguồn dữ liệu chính, kèm Timeout/Retry/Circuit Breaker và dự phòng (06/12). Chi tiết: `docs/huong-dan-airline-api-gia.md`.
- [x] 🟡 Đổi trạng thái chuyến qua **RabbitMQ** (hãng → flight-service → booking-service hủy hàng loạt, hoàn 100%, thông báo khách) (08/12). Chi tiết: `docs/kich-ban-hang-huy-chuyen.md`.
- [ ] 🟢 Thêm `airline-api` vào Dockerfile / docker-compose khi làm phần Docker (đặt `AIRLINE_API_URL` trỏ tới tên container).
- [ ] 🟢 Resilience4j cho **booking-service → flight-service** (hiện mới có xử lý lỗi Feign trả 503).
- [ ] 🟢 Tính năng so sánh giá: thử trên giao diện với dữ liệu kết quả có sẵn (mới kiểm tra khối hiển thị khi lỗi/không có dữ liệu bằng giao diện; kết quả thành công kiểm bằng API).
