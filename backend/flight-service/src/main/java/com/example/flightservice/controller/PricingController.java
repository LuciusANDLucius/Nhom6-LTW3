package com.example.flightservice.controller;

import com.example.flightservice.model.PricingPolicy;
import com.example.flightservice.service.PricingPolicyService;
import org.springframework.web.bind.annotation.*;

/**
 * API chính sách giá, phí và thuế của SÀN bán vé:
 * - GET /api/pricing/policy: công khai (khách hàng và booking-service đọc để tính giá + phí + thuế).
 * - PUT /api/pricing/policy: chỉ ADMIN của sàn (chặn tại api-gateway).
 */
@RestController
@RequestMapping("/api/pricing")
public class PricingController {
    private final PricingPolicyService policyService;

    public PricingController(PricingPolicyService policyService) {
        this.policyService = policyService;
    }

    @GetMapping("/policy")
    public PricingPolicy getPolicy() {
        return policyService.getCurrent();
    }

    @PutMapping("/policy")
    public PricingPolicy updatePolicy(@RequestBody PricingPolicy request) {
        return policyService.update(request);
    }
}
