package com.example.bookingservice.repository;

import com.example.bookingservice.model.VoucherUsage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VoucherUsageRepository extends JpaRepository<VoucherUsage, Long> {
    long countByVoucherIdAndUserIdAndStatus(Long voucherId, Long userId, String status);

    Optional<VoucherUsage> findByBookingId(Long bookingId);
}
