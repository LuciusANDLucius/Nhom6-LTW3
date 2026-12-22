package com.example.bookingservice.client;

import com.example.bookingservice.exception.AirlineUnavailableException;
import com.example.bookingservice.exception.BadRequestException;
import com.example.bookingservice.exception.SeatRejectedException;
import feign.FeignException;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Lớp gọi hãng để CHỐT / NHẢ ghế, đổi lỗi kỹ thuật của Feign thành lỗi nghiệp vụ dễ hiểu:
 * - Hãng từ chối (409)            -> SeatRejectedException (khách chọn ghế khác)
 * - Dữ liệu sai (400 / 404)       -> BadRequestException
 * - Mất kết nối / timeout / 5xx   -> AirlineUnavailableException (thử lại sau), được CircuitBreaker đếm là lỗi
 */
@Component
public class AirlineSeatGateway {
    private static final Pattern MESSAGE = Pattern.compile("\"message\"\\s*:\\s*\"([^\"]*)\"");

    private final AirlineSeatClient client;
    private final String partnerKey;

    public AirlineSeatGateway(AirlineSeatClient client, @Value("${airline.partner-key}") String partnerKey) {
        this.client = client;
        this.partnerKey = partnerKey;
    }

    @CircuitBreaker(name = "airlineSeat")
    public void confirm(String airlineFlightId, String bookingCode, List<String> seatNumbers) {
        try {
            client.confirm(airlineFlightId, partnerKey, new AirlineSeatClient.ConfirmTicketRequest(bookingCode, seatNumbers));
        } catch (FeignException e) {
            throw translate(e, "chốt ghế");
        }
    }

    @CircuitBreaker(name = "airlineSeat")
    public void release(String airlineFlightId, String bookingCode) {
        try {
            client.release(airlineFlightId, bookingCode, partnerKey);
        } catch (FeignException e) {
            throw translate(e, "nhả ghế");
        }
    }

    private RuntimeException translate(FeignException e, String action) {
        int status = e.status();
        if (status == 409) {
            return new SeatRejectedException(messageOf(e, "Hãng bay từ chối " + action + "!"));
        }
        if (status == 400 || status == 404) {
            return new BadRequestException(messageOf(e, "Hãng bay không chấp nhận yêu cầu " + action + "!"));
        }
        // status = -1 (không kết nối được / timeout), 401 (sai khóa đối tác), 5xx
        return new AirlineUnavailableException("Hệ thống hãng bay tạm thời không phản hồi khi " + action
                + ", vui lòng thử lại sau ít phút!");
    }

    private static String messageOf(FeignException e, String fallback) {
        String body = e.contentUTF8();
        if (body != null) {
            Matcher m = MESSAGE.matcher(body);
            if (m.find()) {
                return m.group(1);
            }
        }
        return fallback;
    }
}
