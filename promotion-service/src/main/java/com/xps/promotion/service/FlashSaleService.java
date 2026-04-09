package com.xps.promotion.service;

import java.time.Duration;
import java.time.Instant;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.promotion.kafka.dto.FlashSalePurchaseEvent;
import com.xps.promotion.dto.request.FlashSalePurchaseRequest;
import com.xps.promotion.dto.response.FlashSalePurchaseResponse;
import com.xps.promotion.entity.FlashSalePurchase;
import com.xps.promotion.entity.FlashSalePurchaseStatus;
import com.xps.promotion.entity.Promotion;
import com.xps.promotion.entity.PromotionItem;
import com.xps.promotion.entity.PromotionType;
import com.xps.promotion.exception.AppException;
import com.xps.promotion.exception.ErrorCode;
import com.xps.promotion.kafka.producer.FlashSalePurchaseProducer;
import com.xps.promotion.redis.cache.FlashSaleRedisCacheService;
import com.xps.promotion.repository.FlashSalePurchaseRepository;
import com.xps.promotion.repository.PromotionItemRepository;
import com.xps.promotion.repository.PromotionRepository;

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
    FlashSalePurchaseProducer flashSalePurchaseProducer;
    PromotionMapper promotionMapper;

    @Transactional
    public FlashSalePurchaseResponse purchase(String promotionItemId, FlashSalePurchaseRequest request) {
        FlashSalePurchase existing = flashSalePurchaseRepository
                .findByIdempotencyKey(request.getIdempotencyKey())
                .orElse(null);
        if (existing != null) {
            return promotionMapper.toResponse(existing);
        }

        PromotionItem promotionItem = promotionItemRepository
                .findActiveFlashSaleItem(promotionItemId, Instant.now())
                .orElseThrow(() -> new AppException(ErrorCode.FLASH_SALE_NOT_ACTIVE));

        Promotion promotion = promotionItem.getPromotion();
        if (promotion.getType() != PromotionType.FLASH_SALE) {
            throw new AppException(ErrorCode.FLASH_SALE_NOT_ACTIVE);
        }
        ensureFlashSaleStockLoaded(promotion, promotionItem);

        String userId = getCurrentUserId();
        Long currentCount = flashSaleRedisCacheService.incrementUserBuyCount(
                userId, promotionItemId, request.getQuantity().longValue());
        if (currentCount == null) {
            throw new AppException(ErrorCode.REDIS_OPERATION_FAILED);
        }

        flashSaleRedisCacheService.expireUserBuyCount(userId, promotionItemId, USER_LIMIT_TTL);

        if (currentCount > promotion.getPerUserLimit()) {
            flashSaleRedisCacheService.incrementUserBuyCount(
                    userId, promotionItemId, -request.getQuantity().longValue());
            throw new AppException(ErrorCode.FLASH_SALE_USER_LIMIT_EXCEEDED);
        }

        Long remaining = flashSaleRedisCacheService.incrementFlashSaleStock(
                promotionItemId, -request.getQuantity().longValue());
        if (remaining == null) {
            flashSaleRedisCacheService.incrementUserBuyCount(
                    userId, promotionItemId, -request.getQuantity().longValue());
            throw new AppException(ErrorCode.REDIS_OPERATION_FAILED);
        }

        if (remaining < 0) {
            flashSaleRedisCacheService.incrementFlashSaleStock(
                    promotionItemId, request.getQuantity().longValue());
            flashSaleRedisCacheService.incrementUserBuyCount(
                    userId, promotionItemId, -request.getQuantity().longValue());
            throw new AppException(ErrorCode.FLASH_SALE_SOLD_OUT);
        }

        FlashSalePurchase purchase = flashSalePurchaseRepository.save(FlashSalePurchase.builder()
                .promotionId(promotion.getPromotionId())
                .promotionItemId(promotionItemId)
                .userId(userId)
                .quantity(request.getQuantity())
                .idempotencyKey(request.getIdempotencyKey())
                .status(FlashSalePurchaseStatus.PENDING)
                .build());

        flashSalePurchaseProducer.send(FlashSalePurchaseEvent.builder()
                .purchaseId(purchase.getPurchaseId())
                .promotionId(purchase.getPromotionId())
                .promotionItemId(purchase.getPromotionItemId())
                .userId(purchase.getUserId())
                .quantity(purchase.getQuantity())
                .idempotencyKey(purchase.getIdempotencyKey())
                .build());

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
}
