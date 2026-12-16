# Nghiên cứu nghiệp vụ đặt vé máy bay: từ lúc tìm chuyến đến khi bay xong

Tài liệu phục vụ **Ý 1** trong góp ý buổi báo cáo 2: *"Tham khảo hệ thống thực tế để xác định đối tượng, thuộc tính, mối quan hệ, quy tắc nghiệp vụ. Chọn thuộc tính phù hợp phạm vi, không cần triển khai toàn bộ nghiệp vụ hàng không."*

Tài liệu gồm hai phần:
- **Phần A (mục 1–14): nghiên cứu** nghiệp vụ thực tế của ngành hàng không, đi theo trình tự thời gian từ lúc khách tìm chuyến đến lúc bay xong.
- **Phần B (mục 15–20): áp dụng vào đề tài**: máy trạng thái, danh sách quy tắc nghiệp vụ, phần nào giữ, phần nào bỏ, hệ thống hiện tại đang thiếu gì.

> **Lưu ý về độ tin cậy.** Phần A tổng hợp từ hiểu biết chung về ngành (mô hình của các hệ thống đặt chỗ GDS như Amadeus, Sabre; chuẩn IATA; chính sách thường thấy của các hãng bay và đại lý trực tuyến). **Chưa được đối chiếu từng điều khoản với nguồn chính thức.** Các con số (phút, giờ, phần trăm, phí) đều là *ví dụ minh họa điển hình*, mỗi hãng mỗi khác. Trước khi đưa vào báo cáo, hãy kiểm chứng với nguồn ở mục 20 (điều khoản vận chuyển của Vietjet, Vietnam Airlines, Bamboo; quy định của Cục Hàng không Việt Nam). Chỗ nào cần kiểm chứng đặc biệt có đánh dấu **[cần kiểm chứng]**.

---

## Mục lục
1. Bức tranh tổng thể và các bên tham gia
2. Thuật ngữ
3. Giai đoạn 1: Tìm chuyến và tình trạng chỗ
4. Giai đoạn 2: Giá vé, hạng vé, hạng ghế
5. Giai đoạn 3: Chọn chuyến và giữ chỗ
6. Giai đoạn 4: Thông tin hành khách và mã đặt chỗ (PNR)
7. Giai đoạn 5: Dịch vụ bổ sung
8. Giai đoạn 6: Thanh toán
9. Giai đoạn 7: Xuất vé và xác nhận
10. Giai đoạn 8: Sau bán vé (thay đổi, hủy, hoàn tiền)
11. Giai đoạn 9: Trước ngày bay (check-in online, giấy tờ, hành lý)
12. Giai đoạn 10: Ngày bay (sân bay, lên máy bay)
13. Giai đoạn 11: Trong chuyến bay và sau khi bay
14. Chuyến bay bất thường (trễ, hủy, đổi giờ, quá tải chỗ)
15. Các máy trạng thái
16. Danh sách quy tắc nghiệp vụ đề xuất (BR)
17. Rủi ro, đồng thời và nhất quán dữ liệu
18. Áp dụng vào đề tài: giữ, đơn giản hóa, bỏ
19. Hiện trạng hệ thống và khoảng trống
20. Nguồn cần kiểm chứng và câu hỏi cho thầy

---

# PHẦN A. NGHIÊN CỨU NGHIỆP VỤ THỰC TẾ

## 1. Bức tranh tổng thể và các bên tham gia

### 1.1. Vòng đời một chuyến đi, nhìn từ phía khách

```mermaid
flowchart LR
    A[Tìm chuyến] --> B[Chọn chuyến + hạng vé]
    B --> C[Giữ chỗ tạm thời]
    C --> D[Nhập thông tin hành khách]
    D --> E[Chọn dịch vụ bổ sung]
    E --> F[Thanh toán]
    F -->|Thành công| G[Xuất vé + xác nhận]
    F -->|Thất bại / hết hạn| X[Nhả chỗ, đặt chỗ hết hiệu lực]
    G --> H{Sau bán}
    H -->|Đổi| I[Đổi vé / đổi tên]
    H -->|Hủy| J[Hủy + hoàn tiền]
    H -->|Giữ nguyên| K[Check-in online]
    K --> L[Ra sân bay: ký gửi, an ninh]
    L --> M[Lên máy bay]
    M --> N[Bay xong: vé chuyển sang đã sử dụng]
    N --> O[Sau chuyến: tích điểm, khảo sát, khiếu nại]
```

### 1.2. Các bên tham gia

| Bên | Vai trò | Quan tâm chính |
|---|---|---|
| **Hành khách** | Người đi máy bay (có thể khác người đặt) | Giá, giờ bay, hành lý, linh hoạt đổi/hủy |
| **Người đặt (booker)** | Người tạo đặt chỗ và thanh toán; có thể là người nhà, công ty, đại lý | Liên lạc, hóa đơn, quyền sửa/hủy |
| **Hãng hàng không** | Sở hữu chuyến bay, ghế, giá, điều kiện vé | Lấp đầy ghế, doanh thu, tuân thủ quy định |
| **Hệ thống đặt chỗ (CRS/GDS)** | Kho dữ liệu chuyến bay, tồn kho chỗ, PNR, vé | Nhất quán tồn kho, không bán trùng |
| **Cổng thanh toán / ngân hàng** | Xử lý giao dịch, hoàn tiền, đối soát | An toàn, tỷ lệ thành công |
| **Sân bay / dịch vụ mặt đất** | Check-in, ký gửi, an ninh, cửa ra máy bay | Thời gian, an toàn |
| **Cơ quan quản lý (Cục Hàng không, an ninh, hải quan)** | Quy định, giấy tờ, an ninh, bồi thường | Tuân thủ |
| **Bộ phận chăm sóc khách hàng / điều hành bay** | Xử lý thay đổi, bất thường, khiếu nại | Phản ứng nhanh khi có sự cố |

### 1.3. Hai "kho dữ liệu" cần tách bạch (điểm cốt lõi của nghiệp vụ)

Trong thực tế luôn có hai khái niệm khác nhau mà người mới hay gộp làm một:

1. **Tồn kho (inventory)**: chuyến bay còn bao nhiêu chỗ, ở hạng nào. Thuộc về **hãng/hệ thống chuyến bay**.
2. **Đặt chỗ (reservation)**: ai đã mua gì, ghế nào, thanh toán chưa. Thuộc về **hệ thống đặt vé**.

Hai kho này phải luôn khớp nhau. Đa số lỗi nghiệp vụ (bán trùng ghế, ghế kẹt không ai dùng, vé mất ghế) đến từ việc hai kho lệch nhau. Đây chính là yêu cầu "nhất quán dữ liệu giữa các service" thầy nhắc ở Ý 3 (flight-service giữ ghế, booking-service giữ vé).

---

## 2. Thuật ngữ

| Thuật ngữ | Nghĩa |
|---|---|
| **PNR** (Passenger Name Record) / mã đặt chỗ | Mã 5–6 ký tự (ví dụ `K7QM2X`) định danh một đặt chỗ; gom hành khách, chuyến bay, liên hệ, dịch vụ |
| **E-ticket** (vé điện tử) | Chứng từ vận chuyển điện tử, có số vé 13 chữ số (3 số đầu là mã hãng); mỗi chặng bay là một "coupon" |
| **Coupon** | Một phần của vé ứng với một chặng bay; có trạng thái riêng (đã cấp, đã check-in, đã bay, đã hoàn...) |
| **Booking class / RBD** (Reservation Booking Designator) | Chữ cái (Y, B, M, Q, J...) chỉ "ngăn chỗ" trong tồn kho; mỗi ngăn có giá và điều kiện riêng |
| **Cabin** | Khoang/hạng ghế vật lý: Economy (phổ thông), Premium Economy, Business (thương gia), First |
| **Fare family** (nhóm giá) | Gói giá do hãng đóng gói, ví dụ "Eco / Deluxe / SkyBoss": gồm hành lý, đổi/hủy, chọn chỗ |
| **Fare basis** | Mã điều kiện giá, quyết định quy tắc đổi/hoàn |
| **Fare rules** | Bộ quy tắc của một giá: hoàn, đổi, thời hạn, phí |
| **ADT / CHD / INF** | Người lớn (≥12 tuổi) / trẻ em (2–<12) / em bé (<2, ngồi cùng người lớn, không có ghế riêng) **[cần kiểm chứng ngưỡng tuổi theo từng hãng]** |
| **TTL** (Ticketing Time Limit) | Hạn chót phải thanh toán/xuất vé, nếu quá hạn đặt chỗ tự hủy |
| **Ancillary** | Dịch vụ bán thêm: hành lý ký gửi, chọn ghế, suất ăn, bảo hiểm, ưu tiên làm thủ tục |
| **IRROPS** (irregular operations) | Bất thường khai thác: trễ, hủy, đổi giờ, đổi tàu bay |
| **No-show** | Khách có vé nhưng không có mặt làm thủ tục/lên máy bay |
| **Overbooking** | Hãng bán nhiều hơn số ghế, dựa trên xác suất có khách no-show |
| **APIS** | Thông tin hành khách gửi trước cho cơ quan xuất nhập cảnh (chuyến quốc tế) |
| **Refund / Reissue / Revalidation** | Hoàn vé / xuất lại vé khi đổi / xác nhận lại vé khi chỉ đổi giờ |
| **Stopover / Connection** | Dừng nghỉ / nối chuyến (ngoài phạm vi đề tài) |

---

## 3. Giai đoạn 1: Tìm chuyến và tình trạng chỗ

### 3.1. Khách làm gì
Nhập: sân bay đi, sân bay đến, ngày đi (và ngày về nếu khứ hồi), số hành khách theo loại (người lớn/trẻ em/em bé), đôi khi hạng khoang. Hệ thống trả danh sách chuyến bay kèm giá.

### 3.2. Hệ thống làm gì
1. **Chuẩn hóa tìm kiếm**: mã sân bay (IATA 3 chữ cái: SGN, HAN, DAD...), ngày theo giờ địa phương sân bay đi.
2. **Tìm lịch bay (schedule)** khớp: chuyến thẳng, chuyến nối chuyến (ngoài phạm vi).
3. **Kiểm tra tình trạng chỗ (availability)**: với từng chuyến, mỗi ngăn giá còn bao nhiêu chỗ. Kết quả thường được **cache vài chục giây đến vài phút** vì tìm kiếm rất nhiều lần hơn đặt chỗ.
4. **Tính giá hiển thị**: giá vé + thuế phí = giá cuối.
5. Lọc chuyến không thể bán: đã cất cánh, đã đóng bán (thường đóng bán trước giờ bay một khoảng ngắn), bị hủy, hết chỗ.

### 3.3. Điểm nghiệp vụ quan trọng
- **Tìm kiếm không giữ chỗ.** Kết quả tìm có thể đã lỗi thời vào lúc khách bấm chọn; hệ thống phải **kiểm tra lại** ở bước chọn/giữ chỗ.
- **Giờ bay là giờ địa phương** từng sân bay (nội địa Việt Nam cùng múi giờ, quốc tế cần xử lý múi giờ).
- **Chuyến đã hủy/trễ** vẫn có thể xuất hiện trong lịch nhưng gắn trạng thái; chuyến hủy không bán.
- **Số ghế hiển thị "còn X chỗ"** thường bị chặn trần (ví dụ chỉ hiện đến 9) để tạo cảm giác khan hiếm và không lộ tồn kho.

### 3.4. Dữ liệu tối thiểu của một chuyến bay
`số hiệu`, `hãng`, `sân bay đi`, `sân bay đến`, `giờ đi`, `giờ đến`, `loại tàu bay` (quyết định sơ đồ ghế), `trạng thái` (SCHEDULED / DELAYED / CANCELLED / DEPARTED / ARRIVED), `giá theo hạng`, `tồn kho theo hạng`.

---

## 4. Giai đoạn 2: Giá vé, hạng vé, hạng ghế

Đây là phần dễ nhầm nhất và là chỗ thầy gợi ý *"ràng buộc hạng vé phải khớp hạng ghế"*.

### 4.1. Ba khái niệm khác nhau

| Khái niệm | Là gì | Ví dụ |
|---|---|---|
| **Hạng khoang (cabin)** | Khu ghế vật lý trên tàu bay | Phổ thông / Thương gia |
| **Hạng vé / nhóm giá (fare family)** | Gói điều kiện khách mua | Tiết kiệm, Tiện ích, Cao cấp, Thương gia |
| **Ngăn chỗ (booking class, RBD)** | Ngăn trong tồn kho, mỗi ngăn có giá và số chỗ | Y, B, M, Q... |

**Quan hệ**: một cabin chứa nhiều ngăn chỗ; mỗi nhóm giá gắn với một hoặc vài ngăn chỗ; vé thuộc nhóm giá nào thì **chỉ được ngồi trong cabin tương ứng**.

```
Cabin Thương gia  ──┬── Nhóm giá "Thương gia"        (ngăn J, C...)
Cabin Phổ thông   ──┬── Nhóm giá "Cao cấp"           (ngăn Y, B...)
                    ├── Nhóm giá "Tiện ích"          (ngăn M, H...)
                    └── Nhóm giá "Tiết kiệm"         (ngăn Q, L, N...)
```

### 4.2. Cấu trúc giá một vé
```
Giá cuối = Giá vé cơ bản (fare)
         + Thuế và phí (thuế sân bay, phí an ninh, phí dịch vụ hành khách, VAT nếu có)
         + Phụ phí nhiên liệu (một số hãng/giai đoạn)
         + Phí dịch vụ của kênh bán (nếu có)
         + Dịch vụ bổ sung
         - Khuyến mại (nếu có)
```
- Thuế phí thường **tính theo hành khách** và theo **chiều bay**, không giảm theo khuyến mại giá vé.
- Em bé (INF) thường tính khoảng một phần nhỏ giá người lớn và không có ghế riêng; trẻ em có thể có mức giá riêng. **[cần kiểm chứng theo hãng]**

### 4.3. Quy tắc theo nhóm giá (ví dụ minh họa, mỗi hãng khác)

| Điều kiện | Tiết kiệm | Tiện ích | Cao cấp | Thương gia |
|---|---|---|---|---|
| Hành lý xách tay | Có | Có | Có | Có (nhiều hơn) |
| Hành lý ký gửi miễn phí | Không | Có | Có | Có |
| Chọn trước chỗ ngồi | Mất phí | Miễn phí | Miễn phí | Miễn phí |
| Đổi chuyến/ngày | Mất phí, hoặc không cho | Cho, ít phí | Cho | Cho, linh hoạt |
| Hoàn vé | Không hoặc hoàn thuế phí | Hoàn một phần | Hoàn nhiều hơn | Hoàn nhiều nhất |
| Ưu tiên làm thủ tục / phòng chờ | Không | Có thể | Có thể | Có |

### 4.5. Điểm nghiệp vụ quan trọng
- **Giá thay đổi theo thời gian và tồn kho** (yield management): cùng chuyến, giá tăng khi ngăn giá rẻ hết chỗ. Vì vậy giá phải được **chốt tại thời điểm giữ chỗ/đặt** và lưu lại vào vé (snapshot), không tính lại sau.
- Vé **phải ghi rõ nhóm giá**, vì quy tắc đổi/hoàn dựa vào đó.
- Khuyến mại có **điều kiện** (thời gian bán, thời gian bay, hạng, số lần dùng). Giảm giá thường chỉ áp lên giá cơ bản, không áp lên thuế phí.

---

## 5. Giai đoạn 3: Chọn chuyến và giữ chỗ

### 5.1. Vì sao cần giữ chỗ
Từ lúc khách chọn chuyến đến lúc thanh toán xong mất vài phút (điền thông tin, chọn dịch vụ, thanh toán). Nếu không giữ chỗ, hai khách có thể cùng mua một ghế cuối. Nếu giữ chỗ vô thời hạn, khách "đặt rồi bỏ" sẽ chiếm ghế của người khác. Giải pháp: **giữ chỗ có thời hạn**.

### 5.2. Hai cấp giữ chỗ trong thực tế

| Cấp | Giữ cái gì | Thời hạn điển hình | Ghi chú |
|---|---|---|---|
| **Giữ tồn kho** | Giảm số chỗ của ngăn giá khi khách bắt đầu đặt | Vài phút đến khoảng 15–30 phút | Chưa gắn ghế cụ thể |
| **Giữ ghế cụ thể** | Khóa một ghế (ví dụ 12A) khi khách chọn ghế | Thường vài phút, gắn với phiên đặt | Hết hạn thì ghế tự nhả |
| **Giữ chỗ sau khi tạo PNR (ticketing time limit)** | Đặt chỗ đã tạo nhưng chưa xuất vé | Từ vài chục phút đến vài giờ, hoặc đến hạn cố định | Nhiều hãng giá rẻ **không** cho giữ, phải trả tiền ngay |

### 5.3. Quy trình giữ ghế chuẩn
1. Khách chọn ghế → hệ thống thử **khóa nguyên tử** ghế đó cho phiên của khách (chỉ thành công nếu ghế còn trống và chưa ai khóa).
2. Khóa có **thời hạn (TTL)**. Hết hạn mà chưa thanh toán thì khóa tự mất, ghế trở lại trống.
3. Khách đổi ghế: nhả ghế cũ, khóa ghế mới.
4. Khi thanh toán thành công: **chuyển khóa thành trạng thái đã bán** (BOOKED). Việc chuyển này phải kiểm tra lại *"mình vẫn còn đang giữ ghế này không"* ngay tại thời điểm chốt.
5. Thanh toán thất bại hoặc khách bỏ: nhả ghế.

### 5.4. Tranh chấp ghế (race condition)
Hai khách chọn cùng ghế cuối cùng ở cùng một thời điểm:
- Chỉ **một** khóa thành công, người còn lại nhận lỗi "ghế vừa có người chọn" và được chọn lại.
- Cơ chế phổ biến: lệnh "đặt nếu chưa có" nguyên tử (set-if-absent) trên bộ nhớ nhanh, hoặc cập nhật có điều kiện trong CSDL (`UPDATE ... WHERE trạng_thái = 'TRỐNG'` và kiểm tra số dòng bị ảnh hưởng).
- **Không được** ghi trạng thái "đã bán" vô điều kiện, vì sẽ ghi đè người khác.

### 5.5. Điểm nghiệp vụ quan trọng
- Thời hạn giữ ghế phải **nhìn thấy được** (đồng hồ đếm ngược) và có hành vi rõ khi hết giờ.
- Giữ chỗ **không phải là đã mua**; khách phải biết đang ở trạng thái nào.
- Hết hạn giữ: hệ thống không được cho thanh toán thành công rồi mới phát hiện ghế đã mất. Phải kiểm tra **trước** khi trừ tiền, hoặc có quy trình hoàn tiền tự động nếu lỡ trừ.

---

## 6. Giai đoạn 4: Thông tin hành khách và mã đặt chỗ (PNR)

### 6.1. Đối tượng
- **Đặt chỗ (Booking/PNR)**: một "hồ sơ" chứa 1 hoặc nhiều hành khách, 1 hoặc nhiều chặng bay, thông tin liên hệ, thanh toán.
- **Hành khách (Passenger)**: mỗi người một bản ghi, có loại (ADT/CHD/INF), họ tên, ngày sinh, giấy tờ, ghế, dịch vụ.
- **Người đặt/liên hệ (Contact/Booker)**: có thể khác hành khách; nhận thông báo và hóa đơn.

> Điều này khớp với việc đề tài đã tách `Booking` và `Passenger`, và thầy khen mục *"Người đặt khác hành khách"*.

### 6.2. Thông tin hành khách thường yêu cầu
| Trường | Quy tắc |
|---|---|
| Họ, tên đệm và tên | **Đúng như giấy tờ tùy thân** (không dấu, viết hoa); sai tên có thể bị từ chối lên máy bay hoặc mất phí sửa |
| Ngày sinh | Dùng để xác định loại hành khách theo tuổi **tại ngày bay**, không phải ngày đặt |
| Giới tính / danh xưng | Có thể bắt buộc để khớp giấy tờ |
| Giấy tờ (CCCD / hộ chiếu) | Nội địa: CCCD/giấy tờ hợp lệ; quốc tế: hộ chiếu còn hạn (thường ≥ 6 tháng) và visa nếu cần **[cần kiểm chứng]** |
| Quốc tịch | Quyết định yêu cầu giấy tờ |
| Điện thoại, email liên hệ | Nhận xác nhận, thông báo thay đổi chuyến |

### 6.3. Quy tắc thành phần hành khách
- Mỗi đặt chỗ phải có **ít nhất 1 người lớn**.
- **Số em bé không vượt quá số người lớn** (mỗi người lớn ôm tối đa 1 em bé). **[cần kiểm chứng]**
- Trẻ em không được đi một mình nếu dưới ngưỡng tuổi quy định (dịch vụ "trẻ em đi một mình" riêng, ngoài phạm vi).
- Tuổi tính theo **ngày khởi hành của chặng đó**; trẻ em đặt khứ hồi có thể đổi loại giữa hai chiều nếu qua sinh nhật.
- Hai người cùng giấy tờ, cùng chuyến thường bị cảnh báo trùng đặt chỗ (chống đặt trùng).

### 6.4. PNR và mã đặt chỗ
- Mã đặt chỗ phải **duy nhất, khó đoán, dễ đọc** (bỏ ký tự dễ nhầm như O/0, I/1).
- Khách dùng mã này (kèm họ) để tra cứu, check-in, yêu cầu đổi/hủy.
- Một PNR có **lịch sử thay đổi** (ai sửa gì, lúc nào) phục vụ đối soát và khiếu nại.

---

## 7. Giai đoạn 5: Dịch vụ bổ sung

| Dịch vụ | Đặc điểm nghiệp vụ |
|---|---|
| **Hành lý ký gửi** | Mua theo gói (ví dụ 20/30/40 kg), **theo hành khách và theo chặng**; mua trước thường rẻ hơn mua tại sân bay |
| **Chọn chỗ ngồi** | Giá theo vị trí (trước, cạnh cửa thoát hiểm, thường); gắn với ghế vật lý; có thể miễn phí theo nhóm giá |
| **Suất ăn / đồ uống** | Mua trước, thường chốt trước giờ bay vài giờ (phải báo bếp) |
| **Bảo hiểm du lịch** | Bên thứ ba; có hợp đồng riêng; hủy được theo điều kiện bảo hiểm |
| **Ưu tiên làm thủ tục / lên tàu** | Quầy riêng, lên máy bay trước |
| **Dịch vụ đặc biệt** (xe lăn, em bé, suất ăn đặc biệt) | Yêu cầu và duyệt trước |

Quy tắc chung:
- Dịch vụ bổ sung **gắn với hành khách và chặng bay** chứ không gắn với đặt chỗ nói chung.
- Phải kiểm tra **tương thích với nhóm giá** (nhóm giá đã bao gồm hành lý 20 kg thì không bán lại gói 20 kg, hoặc bán gói cộng thêm).
- Dịch vụ có **hạn chót mua** (ví dụ trước giờ bay N giờ).
- Khi hủy vé, dịch vụ bổ sung có quy tắc hoàn riêng (nhiều loại không hoàn).

---

## 8. Giai đoạn 6: Thanh toán

### 8.1. Luồng chuẩn
```
Tạo yêu cầu thanh toán (số tiền, mã đặt chỗ, hạn)
   → chuyển khách sang cổng thanh toán / nhập thẻ
   → cổng xử lý, gọi ngân hàng
   → cổng báo kết quả về hệ thống (redirect của khách + callback máy-chủ)
   → hệ thống xác minh kết quả, cập nhật trạng thái
```

### 8.2. Trạng thái thanh toán thường gặp
| Trạng thái | Ý nghĩa |
|---|---|
| `INITIATED` / `PENDING` | Đã tạo, đang chờ khách thanh toán |
| `AUTHORIZED` | Ngân hàng đã giữ tiền, chưa trừ hẳn (thẻ quốc tế hay có bước này) |
| `SUCCESS` / `CAPTURED` | Đã trừ tiền |
| `FAILED` | Thất bại (không đủ tiền, sai OTP, thẻ bị từ chối, ngân hàng lỗi) |
| `EXPIRED` | Quá hạn thanh toán |
| `REFUNDED` / `PARTIALLY_REFUNDED` | Đã hoàn toàn bộ / một phần |

### 8.3. Các tình huống thất bại và cách xử lý
| Tình huống | Hành vi đúng |
|---|---|
| Thẻ bị từ chối / sai OTP | Đặt chỗ **chưa được xác nhận**; giữ chỗ còn hạn thì cho **thử lại** với phương thức khác; hết hạn thì nhả chỗ |
| Khách đóng trình duyệt giữa chừng | Không tin vào trình duyệt; chờ **callback từ cổng** hoặc **chủ động truy vấn** trạng thái giao dịch |
| Cổng báo thành công nhưng hệ thống chưa nhận (mất callback) | Có cơ chế **đối soát** (truy vấn lại theo mã giao dịch) |
| Bị trừ tiền hai lần | Cần **idempotency** (mỗi giao dịch có khóa duy nhất, gửi lại không trừ lần hai) và hoàn lần thừa |
| Thanh toán thành công nhưng ghế đã hết hạn giữ | **Hoàn tiền tự động** hoặc xếp ghế khác; tránh tình trạng khách trả tiền mà không có vé |
| Ngân hàng chậm phản hồi (timeout) | Coi là **chưa rõ kết quả** (không coi là thất bại ngay), kiểm tra lại trước khi nhả ghế hoặc cho thanh toán lại |

### 8.4. Điểm nghiệp vụ quan trọng
- **Số tiền phải tính ở phía máy chủ**, không tin số tiền client gửi lên.
- **Giao dịch tiền** cần bản ghi riêng (bảng Payment) tách khỏi đặt chỗ: một đặt chỗ có thể có nhiều giao dịch (thử lại), cộng thêm giao dịch hoàn tiền.
- Mọi biến động tiền đều phải có **dấu vết (audit log)**.
- Thanh toán là bước **không thể làm lại tùy tiện**; mọi thao tác phải rõ ràng về trạng thái cuối.

---

## 9. Giai đoạn 7: Xuất vé và xác nhận

### 9.1. Xuất vé (ticketing)
Sau khi thanh toán thành công:
1. Hệ thống **chốt ghế** (chuyển từ giữ sang đã bán).
2. Phát hành **vé điện tử**: sinh số vé, gắn mỗi hành khách với từng chặng bay (coupon, trạng thái OPEN FOR USE / "sẵn sàng sử dụng").
3. Đặt chỗ chuyển sang **đã xác nhận**.
4. Gửi **xác nhận** (email/SMS): mã đặt chỗ, hành trình, danh sách hành khách, hành lý, điều kiện vé.
5. Tạo **hóa đơn** (theo yêu cầu: thông tin công ty, mã số thuế).

### 9.2. Quy tắc
- Chỉ xuất vé khi **thanh toán đã thành công** *và* ghế **còn thuộc về đặt chỗ này**.
- Một đặt chỗ đã xác nhận mà **không có ghế** là dữ liệu lỗi nghiêm trọng.
- Thông tin trên xác nhận phải **là bản ghi thời điểm đặt** (giá, nhóm giá, giờ bay lúc đó), không tính lại.
- Gửi email là việc **bất đồng bộ**: lỗi gửi mail **không được** làm hỏng việc xuất vé.

---

## 10. Giai đoạn 8: Sau bán vé (thay đổi, hủy, hoàn tiền)

### 10.1. Các loại thay đổi
| Loại | Mô tả | Thường bị giới hạn bởi |
|---|---|---|
| **Đổi tên / sửa lỗi chính tả** | Sửa vài ký tự; thường không cho đổi hẳn sang người khác | Nhóm giá, hãng |
| **Đổi ngày/giờ/chuyến** | Chuyển sang chuyến khác cùng tuyến | Nhóm giá, còn chỗ, chênh lệch giá, phí đổi |
| **Nâng/hạ hạng** | Chuyển nhóm giá hoặc cabin | Còn chỗ hạng đó, chênh lệch giá |
| **Thêm/bớt dịch vụ** | Mua thêm hành lý, ghế | Hạn chót mua |
| **Hủy vé** | Hủy một hoặc nhiều hành khách/chặng | Nhóm giá, thời điểm hủy |

### 10.2. Hủy và hoàn tiền (thường tính theo mốc thời gian)

Số liệu minh họa, **không phải quy định thật**:

| Thời điểm hủy (trước giờ bay) | Ví dụ mức hoàn | Ghi chú |
|---|---|---|
| Hủy ngay sau khi đặt (khoảng vài giờ đầu, một số thị trường áp dụng "24 giờ cân nhắc") | Hoàn cao | Điều kiện áp dụng khác nhau **[cần kiểm chứng ở Việt Nam]** |
| Trên 72 giờ | Hoàn phần lớn (trừ phí hủy) | |
| 24 – 72 giờ | Hoàn một phần | |
| Dưới 24 giờ (hoặc dưới ngưỡng hãng đặt) | Hoàn rất ít hoặc chỉ hoàn thuế phí | |
| Sau giờ cất cánh / no-show | Không hoàn (có thể hoàn thuế phí không sử dụng) | |

Quy tắc kèm theo:
- Số tiền hoàn = **tổng đã trả − phí hủy theo nhóm giá − phần không hoàn** (dịch vụ không hoàn, phí kênh bán).
- Hoàn về **phương thức thanh toán gốc**, thường mất vài ngày đến vài tuần **[cần kiểm chứng]**.
- Có thể hoàn dưới dạng **tín dụng (voucher)** thay vì tiền mặt, tùy điều kiện.
- **Hủy chặng đi** có thể kéo theo ảnh hưởng chặng về (vé khứ hồi).
- Hủy **một hành khách** trong đặt chỗ nhiều người: các hành khách còn lại giữ nguyên, ghế của người hủy được trả.
- **Hủy phải trả ghế về cho tồn kho**; nếu việc trả ghế lỗi, phải thử lại chứ không bỏ qua (để ghế không bị kẹt mãi ở "đã bán").

### 10.3. Hủy do hãng (chuyến bị hủy/đổi giờ lớn)
Khách có quyền chọn: **đổi sang chuyến khác miễn phí**, **hoàn tiền toàn bộ**, hoặc nhận **tín dụng**. Xem mục 14.

### 10.4. Điều kiện cho phép hủy (tóm tắt)
Chỉ hủy được khi đồng thời: vé **đang hiệu lực** (chưa hủy), chuyến bay **chưa khởi hành** (và chưa quá mốc đóng thay đổi), người hủy **là chủ đặt chỗ hoặc người được ủy quyền**, và **không có giao dịch đang xử lý dở**.

---

## 11. Giai đoạn 9: Trước ngày bay

### 11.1. Theo dõi thay đổi lịch bay
- Hãng có thể đổi giờ, đổi tàu bay (đổi sơ đồ ghế), đổi cửa ra máy bay.
- Hệ thống phải **thông báo cho khách** (email/SMS/app) và cập nhật vé.
- Khách có thể phải **xác nhận lại** nếu thay đổi lớn.

### 11.2. Check-in online
| Mục | Nội dung điển hình |
|---|---|
| Thời điểm mở | Khoảng 24–48 giờ trước giờ bay **[cần kiểm chứng theo hãng]** |
| Thời điểm đóng | Khoảng 1–3 giờ trước giờ bay (đóng sớm hơn quầy sân bay) |
| Điều kiện | Vé đã xác nhận, đủ giấy tờ, không vướng quy định đặc biệt (một số hành khách bắt buộc check-in tại quầy) |
| Kết quả | **Thẻ lên máy bay (boarding pass)** điện tử có mã vạch/QR, số ghế, giờ lên máy bay, cổng |
| Trạng thái coupon | `OPEN FOR USE` → `CHECKED IN` |

Quy tắc:
- Check-in chỉ làm được **một lần cho mỗi hành khách mỗi chặng**.
- Check-in có thể **chốt ghế** (nếu khách chưa chọn ghế, hệ thống tự xếp).
- Hủy check-in được phép đến một mốc nhất định.
- Hành lý ký gửi vẫn phải **làm thủ tục tại quầy/ki-ốt ký gửi**.

### 11.3. Giấy tờ và điều kiện vận chuyển
- **Nội địa**: giấy tờ tùy thân hợp lệ (CCCD, hộ chiếu...). Trẻ em/em bé: giấy khai sinh hoặc giấy tờ thay thế **[cần kiểm chứng]**.
- **Quốc tế**: hộ chiếu còn hạn, visa/miễn visa, tờ khai y tế/nhập cảnh nếu có, APIS.
- **Hành lý**: giới hạn trọng lượng, kích thước, hàng cấm/hạn chế (pin lithium, chất lỏng, vật sắc nhọn...).

---

## 12. Giai đoạn 10: Ngày bay

### 12.1. Dòng thời gian điển hình ngày bay (minh họa)

| Mốc (so với giờ cất cánh, "T") | Sự kiện |
|---|---|
| T − 3 giờ (hoặc theo hãng) | Quầy làm thủ tục mở, ký gửi hành lý |
| T − 60 đến 45 phút | **Quầy ký gửi đóng** (nội địa thường sớm hơn lúc cuối) **[cần kiểm chứng]** |
| T − 45 đến 30 phút | Mở cổng lên máy bay (boarding) |
| T − 25 đến 15 phút | **Cổng đóng**, khách đến sau không được lên máy bay |
| T | Tàu bay đẩy lùi, cất cánh (giờ thực tế có thể khác giờ dự kiến) |

### 12.2. Các bước của khách
1. **Làm thủ tục** (quầy, ki-ốt hoặc đã check-in online): kiểm tra giấy tờ, cân hành lý, in thẻ lên máy bay.
2. **Ký gửi hành lý**: nhận thẻ hành lý; vượt cân phải trả phí tại chỗ.
3. **An ninh soi chiếu**: hành lý xách tay, người.
4. **Chờ tại cổng**, theo dõi thông báo (đổi cổng, trễ chuyến).
5. **Lên máy bay (boarding)**: quét thẻ lên máy bay; hệ thống đối chiếu "người này, chuyến này, ghế này".
6. Đóng cửa, cất cánh.

### 12.3. Tình huống ngày bay
| Tình huống | Xử lý điển hình |
|---|---|
| **No-show** (không đến) | Vé bị đánh dấu không sử dụng; thường **mất giá trị** hoặc chỉ hoàn thuế phí; ghế được tái sử dụng |
| **Đến muộn quá giờ đóng cổng** | Không được lên; xử lý như no-show hoặc phải mua vé mới |
| **Thiếu/sai giấy tờ** | Từ chối vận chuyển; thường không hoàn tiền |
| **Sai tên so với giấy tờ** | Sửa tại quầy (có thể mất phí) hoặc từ chối |
| **Hành lý quá cân / quá kích thước** | Trả phí hoặc từ chối nhận |
| **Quá tải chỗ (overbooking)** | Tìm tình nguyện viên nhường chỗ; bồi thường, xếp chuyến sau; bắt buộc từ chối vận chuyển có quy định bồi thường riêng |
| **Đổi ghế tại sân bay** | Cho phép nếu còn ghế; có thể mất phí |

---

## 13. Giai đoạn 11: Trong chuyến bay và sau khi bay

### 13.1. Trong chuyến
- Phục vụ theo nhóm giá/dịch vụ đã mua (suất ăn mua trước được phục vụ).
- Sự cố bất thường (chuyển hướng, hạ cánh khẩn cấp): xem mục 14.

### 13.2. Sau khi bay xong
| Việc | Nội dung |
|---|---|
| **Cập nhật trạng thái** | Chuyến → `ARRIVED`; coupon → `FLOWN` (đã sử dụng) |
| **Vé hết giá trị sử dụng** | Vé đã bay không thể hủy/hoàn |
| **Đối soát doanh thu** | Ghi nhận doanh thu của hãng khi chuyến đã bay ("doanh thu đã thực hiện") |
| **Tích điểm** | Cộng dặm/điểm theo chặng bay, nhóm giá (nếu có chương trình khách hàng thân thiết) |
| **Khảo sát** | Gửi khảo sát hài lòng |
| **Khiếu nại** | Mất/hỏng hành lý, trễ chuyến, thái độ phục vụ: có **thời hạn tiếp nhận** (ví dụ vài ngày với hành lý hỏng, vài tuần với hành lý chậm) **[cần kiểm chứng]** |
| **Bồi thường** | Theo quy định hiện hành (xem mục 14) |
| **Lưu trữ** | Giữ lịch sử đặt chỗ phục vụ tra cứu, kiểm toán |

---

## 14. Chuyến bay bất thường (trễ, hủy, đổi giờ, quá tải chỗ)

Đây là phần thực tế khó nhất, khách thường bị ảnh hưởng nhiều nhất.

### 14.1. Phân loại
| Loại | Mô tả |
|---|---|
| **Trễ chuyến (delay)** | Giờ cất cánh thực tế trễ hơn kế hoạch |
| **Hủy chuyến (cancellation)** | Hãng hủy hoàn toàn chuyến bay |
| **Đổi giờ lịch bay (schedule change)** | Hãng đổi giờ trước ngày bay (vài giờ đến nhiều tuần) |
| **Đổi tàu bay (equipment change)** | Có thể đổi sơ đồ ghế, mất ghế đã chọn |
| **Chuyển hướng (diversion)** | Hạ cánh sân bay khác |
| **Quá tải chỗ / từ chối vận chuyển** | Số khách vượt số ghế |

### 14.2. Nguyên nhân và ảnh hưởng đến quyền lợi
Quyền lợi của khách thường phụ thuộc **nguyên nhân** (do hãng kiểm soát được, như kỹ thuật, tổ bay, hay ngoài kiểm soát như thời tiết, an ninh) **[cần kiểm chứng theo quy định Việt Nam và Công ước Montreal 1999 cho chuyến quốc tế]**.

### 14.3. Quyền lợi điển hình khi trễ lâu hoặc hủy chuyến
| Việc | Nội dung |
|---|---|
| **Thông báo** | Hãng phải chủ động thông báo qua kênh liên hệ đã đăng ký |
| **Chăm sóc** | Nước uống, suất ăn nhẹ, chỗ nghỉ nếu qua đêm, vận chuyển — theo mức trễ |
| **Lựa chọn của khách** | Đổi sang chuyến khác miễn phí, **hoặc hoàn tiền toàn bộ** (không tính phí hủy) |
| **Bồi thường** | Tùy trường hợp và pháp luật áp dụng **[cần kiểm chứng mức và điều kiện]** |

### 14.4. Hệ quả với hệ thống
- Trạng thái chuyến thay đổi (`SCHEDULED → DELAYED / CANCELLED`) phải **lan truyền** sang mọi vé liên quan: cập nhật hiển thị, gửi thông báo hàng loạt (việc **bất đồng bộ**).
- Vé thuộc chuyến bị hủy: chuyển sang trạng thái cho phép **hoàn tiền không phí** hoặc **đổi chuyến miễn phí**.
- Cần **ghi nhận lý do** và **thời điểm** thay đổi.
- Chuyến đã bị hủy **không còn bán**; ghế không còn giá trị.

---

# PHẦN B. ÁP DỤNG VÀO ĐỀ TÀI

## 15. Các máy trạng thái

### 15.1. Chuyến bay (Flight)
```mermaid
stateDiagram-v2
    [*] --> SCHEDULED
    SCHEDULED --> DELAYED: Hãng báo trễ
    DELAYED --> SCHEDULED: Khôi phục đúng giờ
    SCHEDULED --> CANCELLED: Hãng hủy
    DELAYED --> CANCELLED: Hủy sau khi trễ
    SCHEDULED --> DEPARTED: Cất cánh
    DELAYED --> DEPARTED: Cất cánh
    DEPARTED --> ARRIVED: Hạ cánh
    CANCELLED --> [*]
    ARRIVED --> [*]
```
Chuyến `CANCELLED` không bán, không đổi; `DEPARTED/ARRIVED` không hủy vé.

### 15.2. Ghế (Seat), thuộc flight-service
```mermaid
stateDiagram-v2
    [*] --> AVAILABLE
    AVAILABLE --> HELD: Khách chọn ghế (khóa có TTL)
    HELD --> AVAILABLE: Hết hạn / nhả / thanh toán thất bại
    HELD --> BOOKED: Thanh toán thành công (chốt, kiểm tra còn đang giữ)
    BOOKED --> AVAILABLE: Hủy vé (trả ghế)
```
Quy tắc then chốt: **`BOOKED` chỉ đạt được từ `HELD` của chính người đặt**, không ghi vô điều kiện.

### 15.3. Đặt chỗ (Booking), thuộc booking-service
```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Tạo đặt chỗ, giữ ghế
    PENDING_PAYMENT --> CONFIRMED: Thanh toán thành công
    PENDING_PAYMENT --> PAYMENT_FAILED: Thanh toán thất bại
    PENDING_PAYMENT --> EXPIRED: Hết hạn giữ chỗ
    PAYMENT_FAILED --> PENDING_PAYMENT: Thử lại (còn hạn)
    PAYMENT_FAILED --> EXPIRED: Hết hạn
    CONFIRMED --> CANCELLED: Khách / hãng hủy
    CONFIRMED --> COMPLETED: Chuyến bay đã bay xong
```

### 15.4. Thanh toán (Payment)
`PENDING → SUCCESS | FAILED | EXPIRED`; sau `SUCCESS` có thể `REFUNDED` / `PARTIALLY_REFUNDED`.

### 15.5. Bảng phối hợp trạng thái (bất biến cần luôn đúng)

| Booking | Seat (flight-service) | Payment |
|---|---|---|
| PENDING_PAYMENT | HELD (đúng người đặt) | PENDING |
| CONFIRMED | BOOKED | SUCCESS |
| PAYMENT_FAILED / EXPIRED | AVAILABLE | FAILED / EXPIRED |
| CANCELLED | AVAILABLE | REFUNDED (hoặc không hoàn theo quy tắc) |
| COMPLETED | BOOKED (không còn ý nghĩa tồn kho) | SUCCESS |

> **Bất biến:** không bao giờ tồn tại `Booking = CONFIRMED` mà ghế `≠ BOOKED`, và không có ghế `BOOKED` mà không có `Booking = CONFIRMED` (ngoại trừ ghế dữ liệu mẫu dựng sẵn).

---

## 16. Danh sách quy tắc nghiệp vụ đề xuất (BR)

Đánh số để trích dẫn trong báo cáo. Cột "Trạng thái" so với hệ thống hiện tại (xem mục 19). Ký hiệu: ✅ đã có, 🟡 làm một phần, ❌ chưa.

### Nhóm A. Tồn kho và chuyến bay
| Mã | Quy tắc | Trạng thái |
|---|---|---|
| BR1 | Mỗi ghế của một chuyến chỉ thuộc **một vé đang hiệu lực** tại một thời điểm | 🟡 (có kiểm tra nhưng ghi BOOKED chưa có điều kiện) |
| BR2 | Chuyến đã **CANCELLED** hoặc **đã cất cánh** không được đặt vé | ✅ |
| BR3 | Kết quả tìm chuyến chỉ gồm chuyến **chưa cất cánh** | ✅ |
| BR4 | Số ghế trống hiển thị **theo từng hạng khoang** | ✅ |
| BR5 | Khi chuyến đổi trạng thái (trễ/hủy), người đã đặt **được thông báo** | ❌ |

### Nhóm B. Hạng vé và giá
| Mã | Quy tắc | Trạng thái |
|---|---|---|
| BR6 | **Hạng vé phải khớp hạng ghế**: vé Thương gia ngồi ghế BUSINESS, các hạng còn lại ngồi ECONOMY | ✅ |
| BR7 | Giá chốt **ở phía máy chủ** tại thời điểm đặt, lưu lại vào vé, không tính lại sau | ✅ |
| BR8 | Giá cuối = giá cơ bản × hệ số hạng vé × (1 − khuyến mại) + thuế phí + dịch vụ | ✅ |
| BR9 | Khuyến mại chỉ áp lên giá cơ bản, không áp lên thuế phí | 🟡 |
| BR10 | Mã khuyến mại phải được **kiểm tra hợp lệ** ở máy chủ | ❌ |

### Nhóm C. Giữ chỗ và tranh chấp
| Mã | Quy tắc | Trạng thái |
|---|---|---|
| BR11 | Một ghế chỉ do **một người** giữ tại một thời điểm; người đến sau nhận **409** | ✅ |
| BR12 | Giữ ghế có **thời hạn 10 phút**; hết hạn thì ghế tự nhả | ✅ |
| BR13 | Chốt ghế (BOOKED) chỉ thành công nếu **người đặt đang giữ ghế đó**; hết hạn giữ thì báo lỗi, không đặt được | ❌ (hiện booking giữ lại từ đầu) |
| BR14 | Chốt ghế phải là **cập nhật có điều kiện** (chỉ đổi khi đang ở trạng thái cho phép) | ❌ |

### Nhóm D. Hành khách và đặt chỗ
| Mã | Quy tắc | Trạng thái |
|---|---|---|
| BR15 | Mỗi đặt chỗ có **ít nhất 1 hành khách**; mỗi hành khách một ghế | ✅ |
| BR16 | Họ tên, giấy tờ (CCCD/hộ chiếu), email, số điện thoại **bắt buộc và được kiểm tra** phía máy chủ | 🟡 |
| BR17 | Người đặt có thể **khác** hành khách | ✅ (cấu trúc), 🟡 (giao diện) |
| BR18 | Mã đặt chỗ **duy nhất, khó đoán** | ✅ |
| BR19 | Em bé không vượt số người lớn; mỗi người lớn đi kèm tối đa 1 em bé | ❌ (đề tài hiện 1 hành khách) |

### Nhóm E. Thanh toán
| Mã | Quy tắc | Trạng thái |
|---|---|---|
| BR20 | Vé chỉ **CONFIRMED** khi thanh toán **SUCCESS** | ❌ (thanh toán mô phỏng, luôn thành công) |
| BR21 | Thanh toán **thất bại** → vé `PAYMENT_FAILED`, ghế được **nhả** | ❌ |
| BR22 | Số tiền thanh toán **do máy chủ tính**, không tin client | ✅ |
| BR23 | Mỗi giao dịch có **khóa chống trùng (idempotency)**; gửi lại không trừ hai lần | ❌ |
| BR24 | Đặt chỗ `PENDING_PAYMENT` quá hạn thì **tự hết hiệu lực** và nhả ghế | ❌ |

### Nhóm F. Hủy và hoàn tiền
| Mã | Quy tắc | Trạng thái |
|---|---|---|
| BR25 | Chỉ **chủ vé hoặc ADMIN** được xem và hủy | ✅ |
| BR26 | Chỉ hủy khi vé **đang CONFIRMED** (chưa hủy trước đó) | ✅ |
| BR27 | Không hủy khi chuyến **đã cất cánh** | ✅ |
| BR28 | Không hủy trong vòng **N giờ** trước giờ bay (đề xuất N = 3) | ❌ |
| BR29 | Tiền hoàn **theo mốc giờ** trước giờ bay (ví dụ >72h: 80%, 24–72h: 50%, <24h: 0%) | ❌ |
| BR30 | Hủy xong, ghế phải **về AVAILABLE**; nếu trả ghế lỗi phải **thử lại**, không bỏ qua | ❌ (hiện nuốt lỗi) |
| BR31 | Chuyến bị hãng hủy: khách được **hoàn 100%** | ❌ |

### Nhóm G. Phân quyền và thông báo
| Mã | Quy tắc | Trạng thái |
|---|---|---|
| BR32 | USER chỉ xem **dữ liệu của chính mình** (vé, thông báo, hồ sơ) | 🟡 (vé có; thông báo và hồ sơ chưa) |
| BR33 | ADMIN quản lý chuyến bay, sân bay, xem mọi vé | 🟡 |
| BR34 | Thông báo gửi **bất đồng bộ** (RabbitMQ); lỗi thông báo **không làm hỏng** luồng chính | ✅ |

---

## 17. Rủi ro, đồng thời và nhất quán dữ liệu

### 17.1. Các điểm có thể sai (mỗi điểm cần một kịch bản kiểm thử)
| Rủi ro | Hậu quả | Biện pháp |
|---|---|---|
| Hai khách cùng chọn ghế cuối | Bán trùng ghế | Khóa nguyên tử + cập nhật có điều kiện (BR11, BR14) |
| Chốt ghế vô điều kiện | Ghi đè ghế đã có người | Chỉ chốt từ trạng thái HELD của chính người đặt (BR13) |
| Thanh toán xong nhưng ghế hết hạn giữ | Khách trả tiền không có ghế | Kiểm tra trước khi trừ tiền; hoặc hoàn tiền tự động |
| Lưu vé vào CSDL lỗi sau khi đã chốt ghế | Ghế "kẹt" BOOKED không có vé | Bù trừ: trả ghế lại; **thử lại** nếu trả lỗi (BR30) |
| Hủy vé nhưng trả ghế lỗi | Ghế kẹt BOOKED | Thử lại có giới hạn; ghi vào hàng đợi để xử lý sau |
| Service ghế chết giữa lúc đặt | Vé và ghế lệch nhau | Timeout, retry, circuit breaker, bù trừ |
| Gửi thông báo lỗi | Khách không biết kết quả | Bất đồng bộ + thử lại + khách vẫn xem được trạng thái |
| Redis mất | Mất khóa giữ ghế | Dự phòng: vẫn chặn ở bước chốt bằng CSDL (cập nhật có điều kiện) |

### 17.2. Nguyên tắc nhất quán giữa các service
- **Mỗi dữ liệu có đúng một chủ sở hữu.** Ghế thuộc flight-service; vé thuộc booking-service; người dùng và thông báo thuộc user-service. Service khác **chỉ được gọi API**, không sửa trực tiếp.
- **Đồng bộ ở chỗ cần kết quả ngay và phải đúng** (chốt ghế, kiểm tra chuyến): dùng gọi trực tiếp (OpenFeign).
- **Bất đồng bộ ở chỗ không được làm hỏng luồng chính** (gửi thông báo): dùng hàng đợi (RabbitMQ).
- **Giao dịch phân tán không có commit chung** → dùng mẫu **bù trừ (compensation / saga đơn giản)**: mỗi bước có thao tác hoàn tác tương ứng (chốt ghế ↔ trả ghế).

---

## 18. Áp dụng vào đề tài: giữ, đơn giản hóa, bỏ

### 18.1. Khái niệm thực tế và quyết định

| Khái niệm thực tế | Quyết định | Lý do |
|---|---|---|
| Mã đặt chỗ (PNR) | **Giữ** (`bookingCode`) | Cốt lõi, đã có |
| Người đặt khác hành khách | **Giữ** (tách `Booking` / `Passenger`, có email, SĐT liên hệ) | Phản ánh đúng thực tế |
| Hạng vé và hạng ghế | **Giữ**, ràng buộc khớp nhau (BR6) | Thầy yêu cầu rõ |
| Giữ chỗ có thời hạn | **Giữ** (10 phút, Redis) | Giải quyết tranh chấp |
| Thanh toán (bảng Payment) | **Giữ, bản đơn giản** | Cần để chứng minh thất bại và hoàn tiền |
| Hoàn tiền theo mốc giờ | **Giữ, bản đơn giản** (3 mốc) | Cần cho kịch bản hủy vé |
| Thông báo thay đổi | **Giữ** (RabbitMQ) | Minh họa bất đồng bộ |
| Hãng bay thành đối tượng riêng | **Cân nhắc** (hiện là chuỗi `airline`) | Có thể tách `Airline` nếu cần ERD đẹp |
| Loại hành khách ADT/CHD/INF | **Đơn giản hóa**: chỉ người lớn | Giảm phạm vi |
| Nhiều hành khách mỗi lần đặt | **Hoãn** (ghi rõ giới hạn) | Hiện 1 hành khách |
| Khứ hồi nhiều chặng | **Hoãn** hoặc bỏ | Ngoài phạm vi chính |
| Check-in online / boarding pass | **Bỏ** (hoặc chỉ tra cứu mã đặt chỗ) | Nêu rõ ngoài phạm vi |
| Đổi vé, đổi tên, nâng hạng | **Bỏ** | Nêu rõ ngoài phạm vi |
| Nối chuyến, đa chặng | **Bỏ** | Ngoài phạm vi |
| Tích điểm / khách hàng thân thiết | **Bỏ** | Ngoài phạm vi |
| Hành lý ký gửi chi tiết | **Đơn giản hóa**: gói hành lý là dịch vụ bổ sung | Giảm phạm vi |
| Xuất hóa đơn, thuế chi tiết | **Bỏ** | Ngoài phạm vi |
| Quá tải chỗ (overbooking) | **Bỏ** | Ngoài phạm vi |

### 18.2. Bảng thuộc tính chọn / không chọn (mẫu cho báo cáo)

| Đối tượng | Thuộc tính **chọn** | Thuộc tính **không chọn** và lý do |
|---|---|---|
| **Flight** | số hiệu, hãng, sân bay đi/đến, giờ đi/đến, giá cơ bản, trạng thái, nguồn dữ liệu | loại tàu bay (đơn giản hóa sơ đồ ghế), cổng, giờ thực tế (không mô phỏng điều hành) |
| **Seat** | số ghế, hạng ghế, trạng thái | vị trí cửa sổ/lối đi (không tính phí theo vị trí), cửa thoát hiểm |
| **Booking** | mã đặt chỗ, người đặt, chuyến, hạng vé, tổng tiền, trạng thái, email/SĐT liên hệ | lịch sử sửa đổi chi tiết (ngoài phạm vi), nhiều chặng |
| **Passenger** | họ tên, giấy tờ, ghế | ngày sinh và loại hành khách (chỉ người lớn), quốc tịch (nội địa) |
| **Payment** (cần thêm) | mã giao dịch, đặt chỗ, số tiền, phương thức, trạng thái, thời điểm | chi tiết thẻ (không lưu), phí cổng |
| **Notification** | người nhận, loại, nội dung, đã đọc | kênh SMS/email thật |
| **User** | email, mật khẩu băm, họ tên, SĐT, vai trò | địa chỉ, hồ sơ hành khách thường xuyên |

---

## 19. Hiện trạng hệ thống và khoảng trống

### 19.1. Đã có
- Tách `Booking` / `Passenger`, mã đặt chỗ ngẫu nhiên, snapshot chuyến bay và giá vào vé.
- Giữ ghế 10 phút bằng Redis, trả 409 cho người đến sau.
- Giá do máy chủ tính (hệ số hạng vé, thuế phí, khuyến mại, dịch vụ).
- Hạng vé khớp hạng ghế (kiểm tra ở booking-service và giao diện).
- Hủy vé (chỉ chủ vé/ADMIN, chưa hủy trước đó, chưa cất cánh), trả ghế, gửi thông báo bất đồng bộ.
- Cache kết quả tìm chuyến; dữ liệu kịch bản dựng sẵn (`docs/du-lieu-kich-ban.md`).

### 19.2. Còn thiếu so với nghiên cứu (ưu tiên theo góp ý của thầy)

| Khoảng trống | Quy tắc liên quan | Ghi chú |
|---|---|---|
| Chốt ghế vô điều kiện (còn cửa sổ race hẹp) | BR13, BR14 | Ưu tiên cao: kịch bản tranh chấp ghế |
| Hết hạn giữ ghế mà vẫn đặt được | BR13 | Ưu tiên cao: booking đang giữ lại ghế từ đầu |
| Thanh toán luôn thành công, chưa có đối tượng Payment | BR20–BR24 | Ưu tiên cao: kịch bản thanh toán thất bại |
| Hủy vé nuốt lỗi trả ghế, chưa có quy tắc sát giờ và hoàn tiền | BR28–BR31 | Ưu tiên cao: kịch bản hủy vé |
| Thông báo khi chuyến đổi trạng thái | BR5 | Cần RabbitMQ chiều flight → user |
| Phân quyền hồ sơ và thông báo theo chủ | BR32 | Lỗ hổng bảo mật |
| Kiểm tra đầu vào phía máy chủ (CCCD, email, SĐT) | BR16 | |
| Đếm ngược giữ ghế và hành vi khi hết giờ ở giao diện | BR12 | Ý 4 |

### 19.3. Kịch bản kiểm thử gợi ý (mỗi dòng = một dòng trong bảng "kết quả kịch bản" của báo cáo)

| # | Kịch bản | Dữ liệu dùng | Kết quả mong đợi |
|---|---|---|---|
| 1 | Hai người cùng giành ghế cuối | VV901, ghế 10F | Một người giữ được; người kia nhận 409 và được chọn lại |
| 2 | Hết giờ giữ ghế rồi mới thanh toán | Bất kỳ chuyến; chờ >10 phút | Báo "hết thời gian giữ ghế", ghế được nhả, người khác chọn được |
| 3 | Thanh toán thất bại | Thẻ thử nghiệm bị từ chối | Vé `PAYMENT_FAILED`, ghế về trống, cho thử lại khi còn hạn |
| 4 | Hủy vé đúng điều kiện | Vé còn >72 giờ | Vé CANCELLED, ghế trống, hoàn theo mốc, có thông báo |
| 5 | Hủy sát giờ bay | VV902 | Từ chối hủy với thông báo rõ |
| 6 | Hủy vé đã hủy | Vé CANCELLED | 400 |
| 7 | Đặt chuyến bị hủy | VV904 | 400 |
| 8 | Đặt hạng Thương gia khi hết ghế | VV905 | Báo hết chỗ; vé Thương gia chọn ghế phổ thông bị từ chối |
| 9 | Người dùng A xem vé của B | Hai tài khoản | 403 |
| 10 | flight-service tạm ngưng khi đang đặt | Tắt flight-service | Báo hệ thống bận (503), không để vé và ghế lệch nhau |
| 11 | Redis tắt | Tắt Redis | Tìm chuyến vẫn chạy; chốt ghế vẫn không bán trùng |
| 12 | RabbitMQ tắt | Tắt RabbitMQ | Đặt vé vẫn thành công, thông báo gửi sau |

---

## 20. Nguồn cần kiểm chứng và câu hỏi cho thầy

### 20.1. Nguồn nên đối chiếu (ưu tiên nguồn chính thức)
1. **Điều kiện vận chuyển, điều kiện giá vé, chính sách đổi/hoàn, hành lý** trên website của Vietjet Air, Vietnam Airlines, Bamboo Airways (có tài liệu công khai).
2. **Cục Hàng không Việt Nam (CAAV)**: quy định về vận chuyển hành khách, bồi thường khi trễ/hủy chuyến, quyền của hành khách.
3. **IATA**: chuẩn vé điện tử, mã sân bay và hãng, chuẩn thẻ lên máy bay.
4. **Công ước Montreal 1999**: trách nhiệm hãng vận chuyển quốc tế (trễ, hành lý).
5. Giao diện đặt vé thực tế của các hãng và đại lý trực tuyến: quan sát từng bước, chụp ảnh làm căn cứ ("tham khảo hệ thống thực tế").

### 20.2. Cách ghi nguồn vào báo cáo
Mỗi quy tắc nghiệp vụ (BR) nên kèm một dòng *"Căn cứ"*, ví dụ: *"BR29: tham khảo bảng phí hủy vé theo nhóm giá trên trang điều kiện vé của hãng X (truy cập ngày .../.../...); nhóm đơn giản hóa còn 3 mốc"*. Như vậy trả lời được câu thầy hỏi: *"vì sao chọn như vậy"*.

### 20.3. Câu hỏi nên hỏi thầy
1. Quy tắc hoàn tiền có cần bám sát một hãng cụ thể, hay nhóm tự đặt 3 mốc đơn giản là đủ?
2. Có cần mô phỏng cổng thanh toán (callback, đối soát), hay trạng thái `SUCCESS/FAILED` đơn giản là đủ?
3. Đặt nhiều hành khách và khứ hồi: có bắt buộc, hay ghi rõ "ngoài phạm vi" là được?
4. Việc bù trừ giữa các service (trả ghế khi lỗi): thầy muốn thấy ở mức thử lại đơn giản hay hàng đợi sự kiện?
5. Có cần mô phỏng thông báo qua email/SMS thật, hay lưu vào bảng thông báo là đủ?

---

*Ghi chú cuối: các số liệu thời gian, phí, ngưỡng tuổi trong tài liệu này là minh họa. Khi dùng vào báo cáo, hãy thay bằng số liệu trích từ nguồn đã dẫn và ghi rõ ngày truy cập.*
