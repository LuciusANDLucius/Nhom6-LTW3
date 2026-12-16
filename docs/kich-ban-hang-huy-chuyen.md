# Kịch bản demo: Hãng bay hủy / hoãn chuyến (bất đồng bộ qua RabbitMQ)

## 1. Sơ đồ tuần tự luồng "Hãng hủy chuyến"

```mermaid
sequenceDiagram
    actor Admin as Admin hãng bay
    participant Airline as airline-api (:8084)
    participant MQ as RabbitMQ (:5672)
    participant Flight as flight-service (:8082)
    participant Booking as booking-service (:8083)
    participant User as user-service (:8081)

    Admin->>Airline: POST /v1/admin/flights/{số hiệu}/status (CANCELLED)
    Airline->>Airline: Lưu overlay trạng thái + ghi audit log
    Airline-->>MQ: Publish flight.status.changed (airline.exchange)
    Airline-->>Admin: 200 OK (nếu MQ lỗi vẫn 200 kèm warning)

    MQ-->>Flight: Consume flight.status.queue
    Flight->>Flight: Kiểm tra idempotent (eventId)
    Flight->>Flight: Cập nhật flight_db -> CANCELLED (không đụng ghế) + xóa cache Redis
    Flight-->>MQ: Publish flight.cancelled (flight.exchange, kèm flightId)

    MQ-->>Booking: Consume booking.flight.events.queue
    loop Từng đơn CONFIRMED của chuyến
        Booking->>Booking: Đổi CANCELLED_BY_AIRLINE, refundAmount = 100%, lưu cancelReason (thử lại tối đa 3 lần, lỗi -> DLQ)
        Booking-->>MQ: Publish FLIGHT_CANCELLED (booking.exchange)
    end

    MQ-->>User: Consume notification.queue
    User->>User: Lưu thông báo hoàn 100% cho từng khách
```

## 2. Vì sao dùng bất đồng bộ (RabbitMQ) và cách chịu lỗi

Luồng hãng bay hủy hoặc hoãn chuyến sử dụng giao tiếp **bất đồng bộ qua RabbitMQ** vì đây là thao tác phát sinh nhiều xử lý dây chuyền (cập nhật chuyến bay, hủy hàng loạt đơn đặt vé, tính hoàn tiền 100%, gửi thông báo cho hàng chục khách) và `airline-api` thuộc hệ thống độc lập của hãng, không cần biết chi tiết các service bán vé phía sau. Nhờ RabbitMQ, admin hãng nhận phản hồi ngay mà không bị treo hay lỗi theo khi hệ thống bán vé bận hoặc tạm ngưng. Khi **`booking-service` tắt**, sự kiện `flight.cancelled` được giữ bền vững trong `booking.flight.events.queue` và tự động xử lý ngay khi service bật lại; nếu một đơn lỗi quá 3 lần thì đẩy sang Dead-Letter Queue (`booking.flight.events.dlq`) mà không làm hỏng các đơn còn lại. Khi **`RabbitMQ` tắt**, `airline-api` vẫn lưu trạng thái kèm cảnh báo, và cơ chế đồng bộ định kỳ 15 phút (hoặc bấm đồng bộ tay) của `flight-service` sẽ kéo lại trạng thái mới để đồng bộ dữ liệu. Nhờ kiểm tra `eventId` và trạng thái đơn, toàn bộ luồng đảm bảo **idempotent** khi nhận tin trùng.

---

## 3. Các bước demo & lệnh `curl`

### Chuẩn bị
Đảm bảo Docker (`mysql`, `redis`, `rabbitmq`) và các service (`eureka-server`, `api-gateway`, `user-service`, `flight-service`, `booking-service`, `airline-api`) đang chạy. Nạp khóa nội bộ:
```bash
set -a; . backend/.env; set +a
KEY="$AIRLINE_API_INTERNAL_KEY"
DATE="2026-12-13"
```

### Kịch bản 1: Hãng hủy chuyến có 2 booking `CONFIRMED`
1. Tạo chuyến mới `VV771` trên `airline-api` và đồng bộ sang `flight-service`:
   ```bash
   curl -X POST http://localhost:8084/v1/admin/flights \
     -H "Content-Type: application/json" -H "X-Internal-Key: $KEY" \
     -d "{\"flightNumber\":\"VV771\",\"date\":\"$DATE\",\"from\":\"SGN\",\"to\":\"HAN\",\"departureTime\":\"${DATE}T08:00:00\",\"arrivalTime\":\"${DATE}T10:10:00\",\"baseFare\":1400000}"

   curl -X POST http://localhost:8900/api/flights/sync -H "Authorization: Bearer $ADMIN_TOKEN"
   ```
2. Hai khách hàng đặt 2 vé `CONFIRMED` trên chuyến `VV771` (`POST /api/bookings`).
3. Admin hãng hủy chuyến:
   ```bash
   curl -X POST "http://localhost:8084/v1/admin/flights/VV771/status?date=$DATE" \
     -H "Content-Type: application/json" -H "X-Internal-Key: $KEY" \
     -d '{"status":"CANCELLED","reason":"Thời tiết xấu tại Nội Bài"}'
   ```
- **Mong đợi**: trong vài giây, `VV771` ở `flight_db` thành `CANCELLED` (không đổi trạng thái ghế), cả 2 booking thành `CANCELLED_BY_AIRLINE` với `refundAmount = totalPrice`, 2 khách nhận thông báo `FLIGHT_CANCELLED`.
- **Kết quả thực tế (08/12/2026)**:
  - `GET /api/flights/449` → `"status":"CANCELLED"`, `"availableSeats":58` (2 ghế đã đặt không bị đổi).
  - Booking `BKLUW443` (user 2) & `BKJYK43D` (user 3) → đều `"status":"CANCELLED_BY_AIRLINE"`, `"totalPrice":2200000.00`, `"refundAmount":2200000.00`, `"cancelReason":"Thời tiết xấu tại Nội Bài"`.
  - Thông báo mới nhất của cả 2 khách: `FLIGHT_CANCELLED | Chuyến VV771 (SGN → HAN) đã bị hãng hủy (Thời tiết xấu tại Nội Bài). Vé BKLUW443 được hoàn tiền 100% (2200000.00đ).`

### Kịch bản 2: Gửi trùng cùng `eventId` (Idempotency)
```bash
# Gửi 2 lần cùng eventId = dup-test-event-001 vào airline.exchange qua RabbitMQ Management API
curl -u guest:guest -X POST "http://localhost:15672/api/exchanges/%2F/airline.exchange/publish" \
  -H "Content-Type: application/json" \
  -d '{"properties":{"content_type":"application/json"},"routing_key":"flight.status.changed","payload":"{\"eventId\":\"dup-test-event-001\",\"externalId\":\"VV771-2026-12-13\",\"flightNumber\":\"VV771\",\"flightDate\":\"2026-12-13\",\"oldStatus\":\"SCHEDULED\",\"newStatus\":\"CANCELLED\",\"reason\":\"Test trung su kien\",\"newDepartureTime\":\"2026-12-13T08:00:00\"}","payload_encoding":"string"}'
```
- **Mong đợi**: không lỗi, không tạo thêm thông báo trùng.
- **Kết quả thực tế**: `{"routed":true}` cả 2 lần; số lượng thông báo của user 2 giữ nguyên `2` (không tăng).

### Kịch bản 3: Tắt RabbitMQ → hãng vẫn hủy được → bật lại + đồng bộ dự phòng
```bash
docker stop nhom6-rabbitmq

curl -X POST "http://localhost:8084/v1/admin/flights/VV772/status?date=$DATE" \
  -H "Content-Type: application/json" -H "X-Internal-Key: $KEY" \
  -d '{"status":"CANCELLED","reason":"Hủy khi RabbitMQ tạm tắt"}'

docker start nhom6-rabbitmq
# Chờ ~6 giây rồi bấm đồng bộ (hoặc chờ chu kỳ 15 phút)
curl -X POST http://localhost:8900/api/flights/sync -H "Authorization: Bearer $ADMIN_TOKEN"
```
- **Mong đợi**: `airline-api` vẫn trả `200 OK` kèm trường `warning`; `flight-service` giữ `SCHEDULED` cho tới khi đồng bộ lại thì chuyển thành `CANCELLED`.
- **Kết quả thực tế**:
  - Khi RabbitMQ tắt: `HTTP 200`, `"status":"CANCELLED"`, `"warning":"Thao tác đã lưu nhưng chưa gửi được sự kiện RabbitMQ (AmqpConnectException). flight-service sẽ tự cập nhật ở lần đồng bộ tiếp theo."`
  - Trước đồng bộ: `VV772 SCHEDULED`.
  - Sau `POST /api/flights/sync`: `VV772 CANCELLED`.

### Kịch bản 4: Tắt `booking-service` → hãng hủy chuyến → bật lại `booking-service`
```bash
# 1. Đặt vé BKFBZAEY (id=4) trên chuyến VV773 (flightId=451), rồi dừng booking-service
# 2. Hãng hủy VV773:
curl -X POST "http://localhost:8084/v1/admin/flights/VV773/status?date=$DATE" \
  -H "Content-Type: application/json" -H "X-Internal-Key: $KEY" \
  -d '{"status":"CANCELLED","reason":"Điều chỉnh khai thác (test booking-service tắt)"}'
# 3. Kiểm tra tin nhắn nằm chờ trong queue:
curl -u guest:guest "http://localhost:15672/api/queues/%2F/booking.flight.events.queue"
# 4. Bật lại booking-service và kiểm tra đơn id=4
```
- **Mong đợi**: tin nhắn nằm trong `booking.flight.events.queue` khi `booking-service` tắt; vừa bật lại là tiêu thụ và hủy đơn + hoàn 100%.
- **Kết quả thực tế**:
  - Lúc `booking-service` tắt: `VV773` đã chuyển `CANCELLED` ở `flight-service`, queue báo `consumers: 0, messages_ready: 1`.
  - Ngay sau khi bật lại `booking-service`: log in `Nhận sự kiện flight.cancelled cho chuyến VV773 (flightId=451), số booking CONFIRMED cần xử lý: 1`; đơn `BKFBZAEY` chuyển thành `CANCELLED_BY_AIRLINE`, `refundAmount: 2200000.00`.

### Kịch bản 5: Hãng hoãn chuyến (`DELAYED`)
```bash
curl -X POST "http://localhost:8084/v1/admin/flights/VV774/status?date=$DATE" \
  -H "Content-Type: application/json" -H "X-Internal-Key: $KEY" \
  -d "{\"status\":\"DELAYED\",\"newDepartureTime\":\"${DATE}T16:30:00\",\"reason\":\"Bảo trì kỹ thuật\"}"
```
- **Mong đợi**: `flight-service` cập nhật trạng thái `DELAYED` và giờ bay mới `16:30`; booking giữ nguyên `CONFIRMED`; khách nhận thông báo `FLIGHT_DELAYED`.
- **Kết quả thực tế**:
  - `GET /api/flights/452` → `"status":"DELAYED"`, `"departureTime":"2026-12-13T16:30:00"`, `"arrivalTime":"2026-12-13T18:40:00"`.
  - Booking `BKGJQP2T` giữ nguyên `"status":"CONFIRMED"`.
  - Thông báo của user 2: `FLIGHT_DELAYED | Chuyến VV774 (SGN → HAN) bị hoãn (Bảo trì kỹ thuật). Giờ khởi hành mới: 16:30 13/12/2026. Vé BKGJQP2T vẫn còn hiệu lực.`
