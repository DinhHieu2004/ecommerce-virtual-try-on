package com.xps.marketing.service;

import java.time.Duration;
import java.time.Instant;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.marketing.dto.request.FlashSalePurchaseRequest;
import com.xps.marketing.dto.response.FlashSalePurchaseResponse;
import com.xps.marketing.entity.FlashSalePurchase;
import com.xps.marketing.entity.FlashSalePurchaseStatus;
import com.xps.marketing.entity.Promotion;
import com.xps.marketing.entity.PromotionItem;
import com.xps.marketing.entity.PromotionType;
import com.xps.marketing.exception.AppException;
import com.xps.marketing.exception.ErrorCode;
import com.xps.marketing.redis.cache.FlashSaleRedisCacheService;
import com.xps.marketing.repository.FlashSalePurchaseRepository;
import com.xps.marketing.repository.PromotionItemRepository;
import com.xps.marketing.repository.PromotionRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class FlashSaleService {
    static final Duration USER_LIMIT_TTL = Duration.ofHours(6);

    PromotionItemRepository promotionItemRepository;
    PromotionRepository promotionRepository;
    FlashSalePurchaseRepository flashSalePurchaseRepository;
    FlashSaleRedisCacheService flashSaleRedisCacheService;
    PromotionMapper promotionMapper;
    PromotionSyncOutboxService promotionSyncOutboxService;

    @Transactional
    public FlashSalePurchaseResponse purchase(String promotionItemId, FlashSalePurchaseRequest request) {
        String userId = getCurrentUserId();
        FlashSalePurchase existing = flashSalePurchaseRepository
                .findByIdempotencyKey(request.getIdempotencyKey())
                .orElse(null);
        if (existing != null) {
            assertSamePurchase(existing, promotionItemId, userId, request.getQuantity());
            return promotionMapper.toResponse(existing);
        }

        PromotionItem promotionItem = promotionItemRepository
                .findActiveFlashSaleItemForUpdate(promotionItemId, Instant.now())
                .orElseThrow(() -> new AppException(ErrorCode.FLASH_SALE_NOT_ACTIVE));

        Promotion promotion = promotionItem.getPromotion();
        if (promotion.getType() != PromotionType.FLASH_SALE) {
            throw new AppException(ErrorCode.FLASH_SALE_NOT_ACTIVE);
        }
        existing = flashSalePurchaseRepository
                .findByIdempotencyKey(request.getIdempotencyKey())
                .orElse(null);
        if (existing != null) {
            assertSamePurchase(existing, promotionItemId, userId, request.getQuantity());
            return promotionMapper.toResponse(existing);
        }

        long currentCount = flashSalePurchaseRepository.sumReservedQuantityByUser(promotionItemId, userId);
        if (Math.addExact(currentCount, request.getQuantity().longValue()) > promotion.getPerUserLimit()) {
            throw new AppException(ErrorCode.FLASH_SALE_USER_LIMIT_EXCEEDED);
        }

        int soldQuantity = promotionItem.getSoldQuantity() == null ? 0 : promotionItem.getSoldQuantity();
        int stockLimit = promotionItem.getStockLimit() == null ? 0 : promotionItem.getStockLimit();
        if (request.getQuantity() > stockLimit - soldQuantity) {
            throw new AppException(ErrorCode.FLASH_SALE_SOLD_OUT);
        }

        promotionItem.setSoldQuantity(Math.addExact(soldQuantity, request.getQuantity()));
        promotionItemRepository.save(promotionItem);

        FlashSalePurchase purchase = flashSalePurchaseRepository.save(FlashSalePurchase.builder()
                .promotionId(promotion.getPromotionId())
                .promotionItemId(promotionItemId)
                .userId(userId)
                .quantity(request.getQuantity())
                .idempotencyKey(request.getIdempotencyKey())
                .status(FlashSalePurchaseStatus.CONFIRMED)
                .processedAt(Instant.now())
                .build());
        promotionSyncOutboxService.enqueuePromotionItemSnapshot(promotionItem);

        return promotionMapper.toResponse(purchase);
    }

    @Transactional
    public void preloadFlashSaleStock(Promotion promotion) {
        if (promotion.getType() != PromotionType.FLASH_SALE) {
            return;
        }

        for (PromotionItem item : promotion.getItems()) {
            int availableStock =
                    Math.max((item.getStockLimit() == null ? 0 : item.getStockLimit()) - item.getSoldQuantity(), 0);
            flashSaleRedisCacheService.setFlashSaleStock(item.getPromotionItemId(), availableStock);
        }
        promotion.setFlashSalePreloaded(true);
        promotionRepository.save(promotion);
    }

    private String getCurrentUserId() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private void ensureFlashSaleStockLoaded(Promotion promotion, PromotionItem promotionItem) {
        if (!flashSaleRedisCacheService.hasFlashSaleStock(promotionItem.getPromotionItemId())) {
            preloadFlashSaleStock(promotion);
        }
    }

    private void assertSamePurchase(
            FlashSalePurchase purchase, String promotionItemId, String userId, Integer quantity) {
        if (!purchase.getPromotionItemId().equals(promotionItemId)
                || !purchase.getUserId().equals(userId)
                || !purchase.getQuantity().equals(quantity)) {
            throw new AppException(ErrorCode.FLASH_SALE_IDEMPOTENCY_CONFLICT);
        }
    }
}
