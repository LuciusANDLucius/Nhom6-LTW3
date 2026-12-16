package com.example.bookingservice.repository;

import com.example.bookingservice.model.Voucher;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface VoucherRepository extends JpaRepository<Voucher, Long> {
    Optional<Voucher> findByCodeIgnoreCase(String code);

    List<Voucher> findAllByOrderByIdDesc();

    @Query("SELECT v FROM Voucher v WHERE v.active = true AND v.startAt <= :now AND v.endAt >= :now " +
            "AND (v.usageLimit IS NULL OR v.usedCount < v.usageLimit) ORDER BY v.id DESC")
    List<Voucher> findActiveVouchers(@Param("now") LocalDateTime now);

    @Modifying
    @Query("UPDATE Voucher v SET v.usedCount = v.usedCount + 1 " +
            "WHERE v.id = :id AND (v.usageLimit IS NULL OR v.usedCount < v.usageLimit)")
    int tryIncrementUsage(@Param("id") Long id);

    @Modifying
    @Query("UPDATE Voucher v SET v.usedCount = CASE WHEN v.usedCount > 0 THEN v.usedCount - 1 ELSE 0 END " +
            "WHERE v.id = :id")
    int decrementUsage(@Param("id") Long id);
}
