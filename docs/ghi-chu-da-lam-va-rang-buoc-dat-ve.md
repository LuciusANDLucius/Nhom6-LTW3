# Ghi chú: cách chạy, việc đã làm và ràng buộc đặt vé

Cập nhật: 23/12/2026. Các ràng buộc ở phần 3 được đối chiếu từ code, không phải từ kế hoạch.

- [1. Chạy và giữ dữ liệu Docker](#1-chạy-và-giữ-dữ-liệu-docker)
- [2. Những gì đã làm](#2-những-gì-đã-làm)
- [3. Ràng buộc đặt vé](#3-ràng-buộc-đặt-vé)
- [4. Hạn chế đã biết và việc còn lại](#4-hạn-chế-đã-biết-và-việc-còn-lại)

---

## 1. Chạy và giữ dữ liệu Docker

Tắt máy **không** làm mất dữ liệu MySQL: dữ liệu nằm trong volume `nhom6-ltw3_mysql-data`. Container chỉ không tự chạy lại sau khi mở máy.

> Tên container `nhom6ltw3-*` dưới đây là của máy đang dùng. Máy khác chạy bằng `docker-compose.yml` thì tên là `nhom6-*`, xem `docs/huong-dan-chay-va-test.md`.

### Làm một lần

Sao lưu dữ liệu:

```bash
docker exec nhom6ltw3-mysql mysqldump -uroot -proot --set-gtid-purged=OFF --databases airline_db booking_db flight_db user_db > ~/Downloads/nhom6-backup.sql
```

Cho container tự chạy lại:

```bash
docker update --restart unless-stopped nhom6ltw3-mysql nhom6ltw3-redis nhom6ltw3-rabbitmq
```

Bật **Docker Desktop → Settings → General → Start Docker Desktop when you sign in**.

### Mỗi lần mở máy

1. Kiểm tra đủ 3 container:

   ```bash
   docker ps --filter name=nhom6ltw3 --format '{{.Names}}: {{.Status}}'
   ```

   Thiếu thì bật bằng tay:

   ```bash
   docker start nhom6ltw3-mysql nhom6ltw3-redis nhom6ltw3-rabbitmq
   ```

2. Bật backend (chạy từ thư mục gốc dự án), đợi 1 đến 2 phút:

   ```bash
   cd backend && mkdir -p ~/nhom6-logs && for s in eureka-server api-gateway flight-service booking-service airline-api; do nohup java -jar $s/target/$s-1.0.0.jar > ~/nhom6-logs/$s.log 2>&1 & done; nohup ./run-user-service.sh > ~/nhom6-logs/user-service.log 2>&1 &
   ```

3. Bật giao diện ở một Terminal khác (từ thư mục gốc dự án):

   ```bash
   cd frontend && npm start
   ```

| Trang | Địa chỉ |
|---|---|
| Khách | http://localhost:3000 |
| Admin sàn | http://localhost:3000/admin |
| Hãng bay | http://localhost:3000/airline |
| Check-in trực tuyến của hãng | http://localhost:3000/airline/checkin |

### Tránh

- Trên máy này đừng chạy `docker compose up`: có thể tạo ra database mới, trống.
- Đừng xóa volume trong Docker Desktop: đó là mất dữ liệu thật.

Khôi phục từ file sao lưu (ghi đè dữ liệu hiện có):

```bash
docker exec -i nhom6ltw3-mysql mysql -uroot -proot < ~/Downloads/nhom6-backup.sql
```

### Gửi email

Điền vào `backend/.env` (file này không lên git), rồi chạy `user-service` bằng `./run-user-service.sh`:

```text
MAIL_ENABLED=true
MAIL_USERNAME=dia_chi_gmail_gui_thu
MAIL_PASSWORD=app_password_viet_lien_16_ky_tu
MAIL_OVERRIDE_TO=dia_chi_nhan_khi_demo
```

`MAIL_OVERRIDE_TO` chuyển **mọi** thư về một địa chỉ, kể cả mã đặt lại mật khẩu của khách. Chỉ dùng khi demo trên máy mình, xong thì xóa dòng này.

---

## 2. Những gì đã làm

### Đã commit vào `main` trên máy (chưa đẩy lên GitHub)

**Ghế và liên thông sàn ↔ hãng**
- Hãng là nơi quyết định cuối cùng về ghế. Khi khách thanh toán, sàn hỏi hãng chốt ghế trước rồi mới ghi nhận tiền.
- Vé đã thanh toán được ghi vào bảng `outbox_event` cùng giao dịch với đơn, rồi gửi sang hãng và gửi lại đến khi thành công. RabbitMQ lỗi cũng không mất vé.
- Tin hãng xử lý lỗi nhiều lần thì vào hàng đợi lỗi `airline.checkin.sync.dlq`.
- Khóa theo từng đơn: thanh toán, hủy, đổi vé, hết hạn và hãng hủy chuyến không cùng sửa một đơn.

**Đặt vé nhiều hành khách**
- Người lớn, trẻ em, em bé. Mỗi người một form, chọn ghế và dịch vụ riêng.
- Hành lý mua ở sàn được gửi sang hãng để tính quá cước tại quầy.

**Voucher**
- Trang chủ và trang đặt vé lấy voucher từ database.

**Email qua Gmail**
- Gửi khi đặt, đổi, hủy vé, hoàn tiền và khi chuyến bị hủy, hoãn, đổi giờ.
- Gửi lỗi thì thử lại, hết lượt vào hàng đợi lỗi `user.events.dlq`.

**Sửa lỗi nghiệp vụ và bảo mật**
- Không hoàn tiền cho đơn chưa thanh toán.
- Tài khoản bị khóa thì token còn hạn cũng bị chặn.
- Che số CCCD ở trang check-in công khai.
- Kiểm tra sức chứa khi hãng đổi tàu bay.

**Tài khoản và nhắc lịch bay**
- **Quên mật khẩu:** mã 6 số qua email. Đổi xong thì mọi phiên đăng nhập cũ bị đăng xuất.
- **Xác minh email:** sau khi đăng ký có bước nhập mã, có thể để sau.
- **Nhắc lịch bay:** email và thông báo trên web khi còn 24 giờ.

---

## 3. Ràng buộc đặt vé

### 3.1. Tài khoản

| Ràng buộc | Giá trị |
|---|---|
| Đặt vé | Phải đăng nhập |
| Xem, thanh toán, hủy, đổi vé | Chỉ chủ đơn hoặc admin sàn |
| Mật khẩu | Ít nhất 6 ký tự |
| Tài khoản bị khóa | Không đăng nhập được, phiên đang mở cũng bị chặn |
| Chưa xác minh email | Vẫn đặt vé được, nhưng không nhận email vé (trừ khi bật `MAIL_OVERRIDE_TO`) |
| Mã 6 số qua email | Hết hạn sau 10 phút, dùng một lần, nhập sai 5 lần thì hỏng |
| Lấy mã mới | Cách nhau 60 giây, tối đa 5 mã mỗi giờ |
| Admin quên mật khẩu | Không đặt lại được bằng email |

### 3.2. Hành khách

| Loại | Tuổi tại ngày bay | Giấy tờ | Ghế |
|---|---|---|---|
| Người lớn | Từ 12 tuổi | Bắt buộc CCCD hoặc hộ chiếu | Riêng |
| Trẻ em | Từ 2 đến dưới 12 tuổi | Bắt buộc ngày sinh, không bắt buộc CCCD | Riêng |
| Em bé | Dưới 2 tuổi | Bắt buộc ngày sinh | Không có, ngồi cùng người lớn |

- Mỗi đơn từ 1 đến **9 hành khách**, tính cả em bé.
- Phải có ít nhất 1 người lớn.
- Mỗi người lớn kèm tối đa **1 em bé**; người đi kèm phải là người lớn trong cùng đơn.
- Mỗi hành khách phải có họ tên. Số giấy tờ không được trùng trong cùng đơn.
- Ngày sinh không được ở tương lai.
- Giao diện còn bắt buộc ngày sinh với người lớn, cùng số điện thoại và email. Server không kiểm tra lại ba thông tin này.

### 3.3. Chuyến bay

- Chuyến bị hủy: không đặt, không thanh toán được.
- **Ngừng bán trước giờ bay 60 phút**, áp dụng cho cả đặt vé, thanh toán và đổi vé.
- Mỗi đơn chỉ có **một chuyến, một chiều**. Giao diện có lựa chọn "Khứ hồi" nhưng chưa đặt được chiều về.

### 3.4. Ghế

- Chọn ghế là tùy chọn. Không chọn thì được xếp hoặc tự chọn khi check-in.
- Ghế phải thuộc đúng chuyến, còn trống, không bị hãng khóa và không trùng trong đơn.
- Đúng khoang: vé Business ngồi khoang thương gia; Eco, Deluxe, SkyBoss ngồi khoang phổ thông.
- Mỗi ghế chỉ một người giữ tại một thời điểm, trong **10 phút**.
- Chống bán quá chỗ: số ghế trống phải đủ cho cả khách đã mua mà chưa chọn ghế.
- Sàn chỉ xem và giữ ghế. Trạng thái ghế do hãng quản lý.

### 3.5. Giá vé

| Hạng vé (mã) | Hệ số so với giá chuyến | Hành lý gồm sẵn | Suất ăn gồm sẵn | Phí chọn ghế |
|---|---|---|---|---|
| Eco (`eco`) | 1,0 | Không | Không | Có |
| Deluxe (`deluxe`) | 1,35 | 20 kg | Không | Miễn phí |
| SkyBoss (`premium`) | 2,2 | 30 kg | 1 suất | Miễn phí |
| Business (`business`) | 3,1 | 40 kg | 1 suất | Miễn phí |

| Khoản | Người lớn | Trẻ em | Em bé |
|---|---|---|---|
| Giá vé | 100% | 85% | 0 |
| Phí dịch vụ và quản trị | 100% | 100% | 0 |
| Phí sân bay | 100% | 50% | 0 |

```text
Tổng tiền = (giá vé − voucher) + phí dịch vụ + phí sân bay + VAT + dịch vụ thêm
VAT       = (giá vé sau giảm + phí dịch vụ) × thuế suất
```

- Phí sân bay và dịch vụ thêm **không** tính VAT.
- Tổng tiền do server tính lại, không tin số tiền giao diện gửi lên.
- Admin sàn chỉnh được các mức phí và thuế. Giá trị ngày 23/12/2026: phí dịch vụ 120.000đ, phí quản trị 80.000đ, phí sân bay 117.181đ, VAT 10%.
- Giá bán riêng cho một chuyến do admin sàn đặt phải cao hơn giá gốc của hãng.

### 3.6. Dịch vụ thêm (tính theo từng khách)

| Dịch vụ | Giá |
|---|---|
| Hành lý 20 / 30 / 40 kg | 200.000 / 300.000 / 400.000đ |
| Phở | 115.000đ |
| Suất ăn gà | 125.000đ |
| Ưu tiên | 140.000đ |
| Bảo hiểm | 44.000đ |
| Ghế hàng 1–4 / hàng 5 / còn lại (chỉ vé Eco) | 40.000 / 90.000 / 30.000đ |

- Hạng vé đã gồm hành lý thì chỉ trả phần chênh khi chọn gói lớn hơn.
- Em bé không mua dịch vụ riêng.
- Mã dịch vụ không có trong bảng giá thì bị từ chối.

### 3.7. Voucher

- Mỗi đơn dùng một mã.
- Mã phải đang bật, trong thời gian áp dụng, còn lượt chung và còn lượt của khách.
- Mức tối thiểu và mức giảm tính trên **giá vé**, không gồm phí, thuế, dịch vụ.
- Giảm theo % có thể bị chặn ở mức tối đa. Số tiền giảm không vượt quá giá vé.
- Lượt dùng được trừ ngay khi giữ chỗ. Đơn hết hạn hoặc hủy khi **chưa thanh toán** thì trả lại lượt; hủy vé **đã thanh toán** thì không trả lại.
- Voucher đã có người dùng thì không xóa được, chỉ tạm ngưng.

### 3.8. Giữ chỗ và thanh toán

1. Tạo đơn thì giữ chỗ **10 phút**, trạng thái `PENDING_PAYMENT`. Nếu ghế đã được giữ từ trước thì thời hạn tính theo ghế hết hạn sớm nhất.
2. Quá 10 phút: đơn thành `EXPIRED`, ghế được nhả. Hệ thống quét mỗi 30 giây.
3. Khi thanh toán, sàn hỏi hãng chốt ghế trước:

| Tình huống | Kết quả |
|---|---|
| Hãng đồng ý | Đơn thành `CONFIRMED`, vé gửi sang hãng |
| Hãng từ chối ghế | Đơn thành `CANCELLED`, chưa trừ tiền, trả lại lượt voucher |
| Hãng không phản hồi | Báo lỗi, đơn vẫn chờ, khách thử lại trong thời hạn giữ chỗ |
| Bấm thanh toán hai lần | Chỉ lần đầu được ghi nhận |

> Thanh toán hiện là **giả lập**, chưa nối cổng thật.

### 3.9. Hủy vé và hoàn tiền

| Trường hợp | Hoàn tiền | Trạng thái |
|---|---|---|
| Hủy khi chưa thanh toán | 0 | `CANCELLED` |
| Khách hủy vé đã thanh toán | **80%** tổng tiền | `REFUND_PENDING`, chờ admin duyệt |
| Hãng hủy chuyến, đã thanh toán | **100%**, hoặc đổi vé miễn phí | `CANCELLED_BY_AIRLINE` |
| Hãng hủy chuyến, chưa thanh toán | 0 | `CANCELLED_BY_AIRLINE` |

- Vé đã thanh toán không hủy được trong **60 phút** trước giờ bay.
- Hủy cả đơn, chưa hủy riêng từng hành khách.
- Chỉ admin sàn duyệt hoàn tiền, và chỉ với đơn có số tiền cần hoàn lớn hơn 0. Sau khi duyệt, đơn thành `REFUNDED`.

### 3.10. Đổi vé

- Chỉ áp dụng cho đơn đã thanh toán mà **hãng hủy chuyến**. Khách không tự đổi vé theo ý muốn.
- Miễn phí, đổi một lần cho mỗi lần hãng hủy, trong **30 ngày** kể từ ngày bay cũ.
- Cùng tuyến, **khác ngày** với chuyến bị hủy, còn đủ ghế đúng khoang.
- Em bé đủ 2 tuổi vào ngày bay mới thì không đổi được sang chuyến đó.

### 3.11. Hãng hoãn hoặc đổi giờ

- Vé vẫn còn hiệu lực. Giờ bay trên đơn được cập nhật, khách nhận thông báo.
- Đơn đang chờ thanh toán cũng theo giờ mới.

### 3.12. Nhắc lịch bay

- Gửi khi còn từ 1 đến 24 giờ trước giờ bay, mỗi chuyến một lần.
- Không nhắc nếu mua hoặc đổi vé trong vòng 24 giờ trước giờ bay.
- Đổi vé sang chuyến mới, hoặc chuyến dời từ 24 giờ trở lên, thì nhắc lại.

### 3.13. Check-in (bên hãng)

| Việc | Thời gian trước giờ bay |
|---|---|
| Check-in trực tuyến | Mở 24 giờ, đóng 45 phút |
| Check-in tại quầy | Mở 3 giờ, đóng 20 phút |
| Lên máy bay | Từ 60 phút |
| Chốt chuyến | Sau khi quầy đóng (20 phút) |

- Tra cứu cần mã đặt chỗ và họ tên khớp với vé.
- Em bé chỉ check-in được sau khi người lớn đi kèm đã check-in, và không ký gửi hành lý.
- Hành lý: tối đa **5 kiện** mỗi khách, mỗi kiện không quá **32 kg**.
- Quá cước **50.000đ/kg**. Mức miễn cước lấy số lớn hơn giữa hạng vé và gói hành lý đã mua.
- Khách đã gửi hành lý mà không lên máy bay: phải dỡ hành lý trước khi chốt chuyến.
- Nhân viên sân bay chỉ thao tác được chuyến khởi hành từ sân bay của mình.

### 3.14. Trạng thái đơn

```text
PENDING_PAYMENT ──► CONFIRMED ──► REFUND_PENDING ──► REFUNDED
      │                 │               ▲
      ├─► EXPIRED       │               │ khách hủy
      ├─► CANCELLED     ▼               │
      └─► CANCELLED_BY_AIRLINE ──► EXCHANGED
                        └─► REFUNDED (hoàn 100%)
```

Đơn `EXCHANGED` là vé còn hiệu lực: vẫn hủy được như vé `CONFIRMED`, và nếu hãng lại hủy chuyến thì được đổi hoặc hoàn tiền tiếp.

---

## 4. Hạn chế đã biết và việc còn lại

**Hạn chế**
- Khóa theo đơn và theo chuyến nằm trong bộ nhớ, chỉ đúng khi chạy **một** `booking-service`.
- Thông báo và email đặt vé chưa đi qua `outbox_event`: RabbitMQ lỗi đúng lúc đó thì mất thông báo. Riêng nhắc lịch bay và đồng bộ vé sang hãng thì đã có.
- Email trong hàng đợi lỗi không tự gửi lại.
- Chưa giới hạn số lần thử theo địa chỉ mạng: người biết email của khách có thể nhập sai mã liên tục để làm hỏng mã của họ.
- Chưa có test tự động.

**Chưa kiểm tra**
- Tải lại trang khi đang giữ ghế.
- Đổi vé có em bé.
- Giao diện check-in tại quầy.
- Nhắc lại lịch bay sau khi đổi vé.

**Có thể làm tiếp**
1. Cổng thanh toán thử (VNPay).
2. Vé điện tử PDF kèm mã QR.
3. Test tự động cho luồng đặt, thanh toán, hủy vé.
4. Vé khứ hồi, hoặc ẩn lựa chọn này.
5. Đối soát vé giữa sàn và hãng.
