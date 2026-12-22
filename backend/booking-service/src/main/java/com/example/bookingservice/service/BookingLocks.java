package com.example.bookingservice.service;

import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Supplier;

/**
 * Khóa theo từng đơn: thanh toán, hủy, đổi vé, hết hạn và hãng hủy chuyến không được cùng sửa một đơn.
 * Phải giữ khóa TRƯỚC khi đọc đơn và đến sau khi giao dịch đã commit, nên giao dịch được mở bên trong khóa.
 * Khóa nằm trong bộ nhớ: đủ khi chỉ chạy một booking-service (giống khóa kho ghế theo chuyến).
 */
@Component
public class BookingLocks {
    private final Map<Long, ReentrantLock> locks = new ConcurrentHashMap<>();
    private final TransactionTemplate transaction;

    public BookingLocks(PlatformTransactionManager transactionManager) {
        this.transaction = new TransactionTemplate(transactionManager);
    }

    public <T> T locked(Long bookingId, Supplier<T> action) {
        ReentrantLock lock = locks.computeIfAbsent(bookingId, k -> new ReentrantLock());
        lock.lock();
        try {
            return action.get();
        } finally {
            lock.unlock();
        }
    }

    public <T> T lockedTransaction(Long bookingId, Supplier<T> action) {
        return locked(bookingId, () -> transaction.execute(status -> action.get()));
    }

    public void inTransaction(Runnable action) {
        transaction.executeWithoutResult(status -> action.run());
    }
}
