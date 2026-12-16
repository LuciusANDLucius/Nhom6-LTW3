package com.example.airlineapi.controller;

import com.example.airlineapi.dto.CheckInLookupResponse;
import com.example.airlineapi.dto.CheckInRequest;
import com.example.airlineapi.dto.CheckInTicketDTO;
import com.example.airlineapi.service.CheckInService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * API công khai cho trang Online Check-in của HÃNG BAY (không đi qua api-gateway của sàn vé).
 * Hành khách nhập mã đặt chỗ (bookingCode) + họ/tên (lastName) để tra cứu, check-in và lấy thẻ lên máy bay.
 */
@RestController
@RequestMapping("/v1/checkin")
public class CheckInController {
    private final CheckInService checkInService;

    public CheckInController(CheckInService checkInService) {
        this.checkInService = checkInService;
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
