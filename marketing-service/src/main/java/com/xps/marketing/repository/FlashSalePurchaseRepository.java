package com.xps.marketing.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.marketing.entity.FlashSalePurchase;

public interface FlashSalePurchaseRepository extends JpaRepository<FlashSalePurchase, String> {
    Optional<FlashSalePurchase> findByIdempotencyKey(String idempotencyKey);

    @Query(
            """
			select coalesce(sum(p.quantity), 0) from FlashSalePurchase p
			where p.promotionItemId = :promotionItemId and p.userId = :userId
			and p.status in (com.xps.marketing.entity.FlashSalePurchaseStatus.PENDING,
							com.xps.marketing.entity.FlashSalePurchaseStatus.CONFIRMED)
			""")
    long sumReservedQuantityByUser(@Param("promotionItemId") String promotionItemId, @Param("userId") String userId);
}
