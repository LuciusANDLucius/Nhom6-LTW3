package com.example.userservice.repository;

import com.example.userservice.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    // Chỉ sửa đúng cột cần sửa để không ghi đè thay đổi cùng lúc (ví dụ admin vừa khóa tài khoản)
    @Transactional
    @Modifying
    @Query("UPDATE User u SET u.password = :password, u.emailVerified = true WHERE u.id = :id")
    void resetPassword(@Param("id") Long id, @Param("password") String password);

    @Transactional
    @Modifying
    @Query("UPDATE User u SET u.emailVerified = true WHERE u.id = :id")
    void markEmailVerified(@Param("id") Long id);

    @Transactional
    @Modifying
    @Query("UPDATE User u SET u.status = :status WHERE u.id = :id")
    void updateStatus(@Param("id") Long id, @Param("status") String status);

    long countByRole(String role);
}
