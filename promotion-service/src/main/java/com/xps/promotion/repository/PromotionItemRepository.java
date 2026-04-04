package com.xps.promotion.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.promotion.entity.PromotionItem;

public interface PromotionItemRepository extends JpaRepository<PromotionItem, String> {

    @Query(
            "select pi from PromotionItem pi join fetch pi.promotion p "
                    + "where pi.promotionItemId = :promotionItemId and p.type = com.xps.promotion.entity.PromotionType.FLASH_SALE "
                    + "and p.status = com.xps.promotion.entity.PromotionStatus.ACTIVE "
                    + "and p.startTime <= :now and p.endTime > :now")
    Optional<PromotionItem> findActiveFlashSaleItem(
            @Param("promotionItemId") String promotionItemId, @Param("now") Instant now);

    @Query(
            "select pi from PromotionItem pi join fetch pi.promotion p "
                    + "where p.status = com.xps.promotion.entity.PromotionStatus.ACTIVE "
                    + "and p.startTime <= :now and p.endTime > :now "
                    + "and pi.variantId in :variantIds")
    List<PromotionItem> findActiveItemsByVariantIds(
            @Param("variantIds") Set<String> variantIds, @Param("now") Instant now);
}
