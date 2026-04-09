package com.xps.promotion.service;

import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Component;

import com.xps.promotion.dto.response.FlashSalePurchaseResponse;
import com.xps.promotion.dto.response.PromotionItemResponse;
import com.xps.promotion.dto.response.PromotionResponse;
import com.xps.promotion.entity.FlashSalePurchase;
import com.xps.promotion.entity.Promotion;
import com.xps.promotion.entity.PromotionItem;
import com.xps.promotion.entity.PromotionType;
import com.xps.promotion.redis.cache.FlashSaleRedisCacheService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionMapper {
    FlashSaleRedisCacheService flashSaleRedisCacheService;

    public PromotionResponse toResponse(Promotion promotion) {
        List<PromotionItemResponse> itemResponses = promotion.getItems().stream()
                .sorted(Comparator.comparing(PromotionItem::getCreatedAt))
                .map(this::toItemResponse)
                .toList();

        return PromotionResponse.builder()
                .promotionId(promotion.getPromotionId())
                .name(promotion.getName())
                .description(promotion.getDescription())
                .type(promotion.getType())
                .discountType(promotion.getDiscountType())
                .discountValue(promotion.getDiscountValue())
                .startTime(promotion.getStartTime())
                .endTime(promotion.getEndTime())
                .status(promotion.getStatus())
                .perUserLimit(promotion.getPerUserLimit())
                .flashSalePreloaded(promotion.isFlashSalePreloaded())
                .items(itemResponses)
                .build();
    }

    public PromotionItemResponse toItemResponse(PromotionItem item) {
        Integer availableStock = null;
        if (item.getPromotion().getType() == PromotionType.FLASH_SALE) {
            Object rawStock = flashSaleRedisCacheService.getFlashSaleStock(item.getPromotionItemId());
            if (rawStock != null) {
                availableStock = Integer.parseInt(String.valueOf(rawStock));
            } else if (item.getStockLimit() != null) {
                availableStock = Math.max(item.getStockLimit() - defaultInt(item.getSoldQuantity()), 0);
            }
        }

        return PromotionItemResponse.builder()
                .promotionItemId(item.getPromotionItemId())
                .productId(item.getProductId())
                .variantId(item.getVariantId())
                .originalPrice(item.getOriginalPrice())
                .promotionalPrice(item.getPromotionalPrice())
                .stockLimit(item.getStockLimit())
                .soldQuantity(item.getSoldQuantity())
                .availableStock(availableStock)
                .build();
    }

    public FlashSalePurchaseResponse toResponse(FlashSalePurchase purchase) {
        return FlashSalePurchaseResponse.builder()
                .purchaseId(purchase.getPurchaseId())
                .promotionId(purchase.getPromotionId())
                .promotionItemId(purchase.getPromotionItemId())
                .userId(purchase.getUserId())
                .quantity(purchase.getQuantity())
                .idempotencyKey(purchase.getIdempotencyKey())
                .status(purchase.getStatus())
                .failureReason(purchase.getFailureReason())
                .requestedAt(purchase.getRequestedAt())
                .processedAt(purchase.getProcessedAt())
                .build();
    }

    private int defaultInt(Integer value) {
        return value == null ? 0 : value;
    }
}
