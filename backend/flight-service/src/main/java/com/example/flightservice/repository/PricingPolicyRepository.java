package com.example.flightservice.repository;

import com.example.flightservice.model.PricingPolicy;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PricingPolicyRepository extends JpaRepository<PricingPolicy, Long> {
}
