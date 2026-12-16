# Tính năng mở rộng: so sánh giá thị trường (SerpApi)

Đây là tính năng **phụ**, hoàn toàn tách khỏi luồng đặt vé. Nó cho khách xem giá tham khảo của các hãng thật trên Google Flights để đối chiếu. Các chuyến đó **không đặt được** qua hệ thống.

## Nguyên tắc thiết kế
| Nguyên tắc | Thực hiện |
|---|---|
| Không ảnh hưởng luồng chính | Lỗi, hết hạn mức hay tắt đều chỉ làm khối "So sánh giá thị trường" ẩn hoặc báo nhẹ nhàng; tìm chuyến và đặt vé không đổi |
| Chỉ đọc | Không ghi gì vào bảng `flights` hay bảng nào khác |
| Mặc định tắt | `price-compare.enabled=false` |
| Không ghi cứng khóa API | Khóa đọc từ biến môi trường `SERPAPI_API_KEY`, không có giá trị mặc định |
| Tiết kiệm lượt gọi | Cache Redis 6 giờ cho kết quả thành công và cho "không có dữ liệu"; hạn mức tối đa 20 lượt gọi ngoài mỗi ngày |
| Chịu lỗi | Timeout 25 giây; mọi lỗi trả về `available=false` kèm lý do, không bao giờ trả 500 |
| Đổi nguồn được | Nằm sau interface `PriceComparisonProvider` |

## Cách bật
Chạy flight-service với hai biến môi trường:
```bash
PRICE_COMPARE_ENABLED=true SERPAPI_API_KEY=<khóa mới của bạn> java -jar flight-service/target/flight-service-1.0.0.jar
```
Không đặt biến nào thì tính năng tắt, khối so sánh giá không hiện trên giao diện.

> **Khóa SerpApi cũ đã lộ trong lịch sử git** (file `application.yml` ban đầu). Hãy vào trang tài khoản SerpApi **đổi khóa mới** và dùng khóa mới ở trên. Xóa khỏi lịch sử git cũng nên làm nếu repo đã đẩy lên GitHub.

## API
| Phương thức | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| GET | `/api/price-compare/status` | Công khai | `{"enabled":true,"dailyLimit":20,"remainingToday":18}` (giao diện dùng để ẩn/hiện khối) |
| GET | `/api/price-compare?from=SGN&to=HAN&date=2026-12-14` | Cần đăng nhập | Giá tham khảo |

Kết quả khi có dữ liệu:
```json
{ "available": true, "source": "Google Flights (SerpApi)", "fetchedAt": "...",
  "cheapestByAirline": [ { "airline": "Vietjet", "flightNumber": "VJ1140", "departureTime": "...", "arrivalTime": "...", "price": 1642781 } ],
  "quotes": [ ... tối đa 10 mức giá, tăng dần ... ] }
```

Khi không có: `"available": false` và `reason` là một trong:

| `reason` | Ý nghĩa | Giao diện hiển thị |
|---|---|---|
| `DISABLED` | Tính năng đang tắt | (khối bị ẩn) |
| `NO_API_KEY` | Bật nhưng chưa đặt khóa | "Tính năng chưa được cấu hình" |
| `QUOTA_EXCEEDED` | Hết 20 lượt trong ngày | "Hôm nay đã hết lượt tra cứu..." |
| `PROVIDER_ERROR` | SerpApi lỗi hoặc không phản hồi | "Nguồn giá tham khảo đang không phản hồi. Bạn vẫn đặt vé bình thường." |
| `NO_DATA` | Google Flights không có dữ liệu cho chặng/ngày đó | "Chưa có dữ liệu giá tham khảo..." |

## Hành vi cần biết
- **Chỉ lấy chuyến bay thẳng đúng tuyến**, bỏ hành trình nối chuyến.
- **Hạn mức tính theo lần gọi thật** (cache trúng không tính; lần gọi lỗi vẫn tính vì có thể đã tốn lượt bên SerpApi).
- Redis không dùng được thì **không gọi nguồn ngoài** (để không mất kiểm soát hạn mức).
- Một số ngày Google Flights không có dữ liệu (ví dụ ngày quá gần): đó là `NO_DATA`, không phải lỗi hệ thống.
- Nhật ký (log) **không ghi URL hay khóa API**; chỉ ghi tên loại lỗi hoặc nội dung lỗi ngắn của SerpApi.

## Kiểm thử đã làm
Thiếu khóa → `NO_API_KEY`; khóa sai → `PROVIDER_ERROR`; hạn mức 1/ngày → lần 2 `QUOTA_EXCEEDED`; gọi thật → 10 mức giá, giá thấp nhất từng hãng; gọi lại → 10ms, bộ đếm không tăng, cache sống 6 giờ; chặng/ngày không có dữ liệu → `NO_DATA` và được cache; chưa đăng nhập → 401; sai mã sân bay hoặc ngày quá khứ → 400.

## Nếu thầy hỏi
**"Sao còn dùng SerpApi?"** Chỉ là tính năng mở rộng để khách đối chiếu giá thị trường, tắt mặc định và tách hẳn khỏi luồng đặt vé; hệ thống không phụ thuộc vào nó. Lỗi hay hết hạn mức chỉ làm khối này báo "tạm thời không có dữ liệu".
