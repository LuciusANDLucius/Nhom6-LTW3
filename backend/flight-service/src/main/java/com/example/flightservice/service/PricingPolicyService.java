package com.example.flightservice.service;

import com.example.flightservice.exception.BadRequestException;
import com.example.flightservice.model.Flight;
import com.example.flightservice.model.PricingPolicy;
import com.example.flightservice.repository.FlightRepository;
import com.example.flightservice.repository.PricingPolicyRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Quản lý chính sách định giá, phí dịch vụ, phí sân bay và thuế VAT của SÀN bán vé.
 */
@Service
public class PricingPolicyService {
    private final PricingPolicyRepository policyRepository;
    private final FlightRepository flightRepository;

    public PricingPolicyService(PricingPolicyRepository policyRepository, FlightRepository flightRepository) {
        this.policyRepository = policyRepository;
        this.flightRepository = flightRepository;
    }

    public PricingPolicy getCurrent() {
        return policyRepository.findById(PricingPolicy.SINGLETON_ID)
                .orElseGet(() -> policyRepository.save(new PricingPolicy()));
    }

    @Transactional
    @CacheEvict(value = "flightSearch", allEntries = true)
    public PricingPolicy update(PricingPolicy req) {
        if (req == null) {
            throw new BadRequestException("Thiếu dữ liệu cấu hình giá, phí và thuế");
        }
        PricingPolicy current = getCurrent();
        if (req.getMarkupPercent() != null) {
            double m = req.getMarkupPercent().doubleValue();
            if (m <= 0 || m > 100) {
                throw new BadRequestException("Biên độ giá sàn phải lớn hơn 0% và tối đa 100% để giá bán sàn cao hơn giá gốc hãng!");
            }
            current.setMarkupPercent(req.getMarkupPercent());
        }
        if (req.getPlatformServiceFee() != null) {
            if (req.getPlatformServiceFee().compareTo(BigDecimal.ZERO) < 0) {
                throw new BadRequestException("Phí dịch vụ sàn không được âm");
            }
            current.setPlatformServiceFee(req.getPlatformServiceFee());
        }
        if (req.getAirportFee() != null) {
            if (req.getAirportFee().compareTo(BigDecimal.ZERO) < 0) {
                throw new BadRequestException("Phí sân bay không được âm");
            }
            current.setAirportFee(req.getAirportFee());
        }
        if (req.getAdminFee() != null) {
            if (req.getAdminFee().compareTo(BigDecimal.ZERO) < 0) {
                throw new BadRequestException("Phí quản trị không được âm");
            }
            current.setAdminFee(req.getAdminFee());
        }
        if (req.getVatRate() != null) {
            double v = req.getVatRate().doubleValue();
            if (v < 0 || v > 30) {
                throw new BadRequestException("Thuế VAT phải trong khoảng 0% đến 30%");
            }
            current.setVatRate(req.getVatRate());
        }
        current.setUpdatedAt(LocalDateTime.now());
        PricingPolicy saved = policyRepository.save(current);

        // Áp dụng lại giá bán sàn (chuyến chốt giá tay giữ nguyên, trừ khi giá chốt không còn cao hơn giá gốc)
        List<Flight> all = flightRepository.findAll();
        for (Flight f : all) {
            if (f.getAirlineBaseFare() != null) {
                f.setPrice(saved.sellingFare(f.getPlatformPrice(), f.getAirlineBaseFare()));
            }
        }
        flightRepository.saveAll(all);
        return saved;
    }
}
