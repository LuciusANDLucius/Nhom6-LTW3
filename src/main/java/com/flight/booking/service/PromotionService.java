package com.flight.booking.service;

import com.flight.booking.entity.Promotion;
import java.util.List;

public interface PromotionService {
    List<Promotion> getAllPromotions();
    Promotion getPromotionById(Long id);
    Promotion savePromotion(Promotion promotion);
    void deletePromotion(Long id);
}

