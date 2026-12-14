package com.example.airlineapi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling   // FlightSeeder bổ sung lịch bay mỗi đêm
public class AirlineApiApplication {
    public static void main(String[] args) {
        SpringApplication.run(AirlineApiApplication.class, args);
    }
}
