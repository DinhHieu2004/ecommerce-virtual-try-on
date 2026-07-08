package com.xps.marketing.repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.marketing.entity.Promotion;
import com.xps.marketing.entity.PromotionStatus;
import com.xps.marketing.entity.PromotionType;

public interface PromotionRepository extends JpaRepository<Promotion, String> {

    @EntityGraph(attributePaths = "items")
    Optional<Promotion> findWithItemsByPromotionId(String promotionId);

    @EntityGraph(attributePaths = "items")
    @Query("select distinct p from Promotion p left join fetch p.items")
    List<Promotion> findAllWithItems();

    @EntityGraph(attributePaths = "items")
    List<Promotion> findByStatus(PromotionStatus status);

    @EntityGraph(attributePaths = "items")
    List<Promotion> findByType(PromotionType type);

    @EntityGraph(attributePaths = "items")
    List<Promotion> findByTypeAndStatus(PromotionType type, PromotionStatus status);

    @EntityGraph(attributePaths = "items")
    @Query("select distinct p from Promotion p left join fetch p.items "
            + "where p.status = com.xps.marketing.entity.PromotionStatus.ACTIVE "
            + "and p.startTime <= :now and p.endTime > :now")
    List<Promotion> findActivePromotions(@Param("now") Instant now);

    @EntityGraph(attributePaths = "items")
    @Query("select distinct p from Promotion p left join fetch p.items "
            + "where p.type = com.xps.marketing.entity.PromotionType.FLASH_SALE "
            + "and p.flashSalePreloaded = false and p.startTime <= :preloadUntil and p.endTime > :now")
    List<Promotion> findFlashSalesToPreload(@Param("now") Instant now, @Param("preloadUntil") Instant preloadUntil);

    List<Promotion> findByStatusInAndStartTimeLessThanEqual(Collection<PromotionStatus> statuses, Instant now);

    List<Promotion> findByStatusAndEndTimeLessThanEqual(PromotionStatus status, Instant now);
}
