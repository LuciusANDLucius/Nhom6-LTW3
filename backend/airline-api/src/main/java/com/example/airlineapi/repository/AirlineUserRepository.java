package com.example.airlineapi.repository;

import com.example.airlineapi.model.AirlineUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AirlineUserRepository extends JpaRepository<AirlineUser, Long> {
    Optional<AirlineUser> findByEmail(String email);

    long countByRole(String role);

    long countByRoleAndStatus(String role, String status);
}
