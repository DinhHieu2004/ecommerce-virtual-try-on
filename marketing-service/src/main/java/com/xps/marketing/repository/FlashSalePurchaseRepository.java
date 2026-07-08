package com.xps.marketing.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.marketing.entity.FlashSalePurchase;

public interface FlashSalePurchaseRepository extends JpaRepository<FlashSalePurchase, String> {
    Optional<FlashSalePurchase> findByIdempotencyKey(String idempotencyKey);
}
