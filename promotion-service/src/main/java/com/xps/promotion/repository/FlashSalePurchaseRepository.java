package com.xps.promotion.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.promotion.entity.FlashSalePurchase;

public interface FlashSalePurchaseRepository extends JpaRepository<FlashSalePurchase, String> {
    Optional<FlashSalePurchase> findByIdempotencyKey(String idempotencyKey);
}
