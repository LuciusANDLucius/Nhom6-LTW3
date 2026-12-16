package com.example.airlineapi.controller;

import com.example.airlineapi.dto.AirlineSeatDTO;
import com.example.airlineapi.dto.CheckInLookupResponse;
import com.example.airlineapi.dto.CheckInRequest;
import com.example.airlineapi.dto.CheckInTicketDTO;
import com.example.airlineapi.service.AirlineSeatService;
import com.example.airlineapi.service.CheckInService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * API công khai cho trang Online Check-in của HÃNG BAY (không đi qua api-gateway của sàn vé).
 * Hành khách nhập mã đặt chỗ (bookingCode) + họ/tên (lastName) để tra cứu, chọn ghế (nếu chưa có), check-in và lấy thẻ lên máy bay.
 */
@RestController
@RequestMapping("/v1/checkin")
public class CheckInController {
    private final CheckInService checkInService;
    private final AirlineSeatService seatService;

    public CheckInController(CheckInService checkInService, AirlineSeatService seatService) {
        this.checkInService = checkInService;
        this.seatService = seatService;
    }

    @GetMapping("/lookup")
    public CheckInLookupResponse lookupGet(@RequestParam String bookingCode,
                                           @RequestParam String lastName) {
        return checkInService.lookupForPassenger(bookingCode, lastName);
    }

    @PostMapping("/lookup")
    public CheckInLookupResponse lookupPost(@RequestBody Map<String, String> body) {
        String code = body == null ? null : body.get("bookingCode");
        String lastName = body == null ? null : body.get("lastName");
        return checkInService.lookupForPassenger(code, lastName);
    }

    // Sơ đồ ghế của chuyến bay phục vụ hành khách chọn ghế miễn phí lúc Online Check-in (ẩn PII hành khách khác)
    @GetMapping("/seats")
    public List<AirlineSeatDTO> seatsForCheckIn(
            @RequestParam String flightNumber,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return seatService.getSeatsPublic(flightNumber, date);
    }

    @PostMapping
    public List<CheckInTicketDTO> checkIn(@RequestBody CheckInRequest request) {
        return checkInService.onlineCheckIn(request);
    }

    @GetMapping("/boarding-pass/{bookingCode}")
    public List<CheckInTicketDTO> boardingPass(@PathVariable String bookingCode,
                                               @RequestParam String lastName) {
        return checkInService.getBoardingPasses(bookingCode, lastName);
    }
}
