package com.xps.promotion.service;

import java.time.Instant;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.xps.promotion.entity.Promotion;
import com.xps.promotion.entity.PromotionStatus;
import com.xps.promotion.repository.PromotionRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionScheduler {
    PromotionRepository promotionRepository;
    FlashSaleService flashSaleService;
    PromotionSyncOutboxService promotionSyncOutboxService;

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void syncStatusAndPreloadStock() {
        Instant now = Instant.now();

        List<Promotion> shouldActivate = promotionRepository.findByStatusInAndStartTimeLessThanEqual(
                List.of(PromotionStatus.DRAFT, PromotionStatus.SCHEDULED), now);
        for (Promotion promotion : shouldActivate) {
            if (promotion.getEndTime().isAfter(now)) {
                promotion.setStatus(PromotionStatus.ACTIVE);
            } else {
                promotion.setStatus(PromotionStatus.DISABLED);
            }
        }
        promotionRepository.saveAll(shouldActivate);
        shouldActivate.forEach(
                promotion -> promotionSyncOutboxService.enqueuePromotionSnapshot(promotion.getPromotionId()));

        List<Promotion> shouldDisable =
                promotionRepository.findByStatusAndEndTimeLessThanEqual(PromotionStatus.ACTIVE, now);
        for (Promotion promotion : shouldDisable) {
            promotion.setStatus(PromotionStatus.DISABLED);
        }
        promotionRepository.saveAll(shouldDisable);
        shouldDisable.forEach(
                promotion -> promotionSyncOutboxService.enqueuePromotionSnapshot(promotion.getPromotionId()));

        List<Promotion> flashSalesToPreload = promotionRepository.findFlashSalesToPreload(now, now.plusSeconds(60));
        for (Promotion promotion : flashSalesToPreload) {
            flashSaleService.preloadFlashSaleStock(promotion);
            promotionSyncOutboxService.enqueuePromotionSnapshot(promotion.getPromotionId());
        }
    }
}
