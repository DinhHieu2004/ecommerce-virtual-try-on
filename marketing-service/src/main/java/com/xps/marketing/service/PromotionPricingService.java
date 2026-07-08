package com.xps.marketing.service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.xps.marketing.dto.request.PromotionPricingRequest;
import com.xps.marketing.dto.response.PromotionPricingResponse;
import com.xps.marketing.entity.Promotion;
import com.xps.marketing.entity.PromotionItem;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionPricingService {
    PromotionService promotionService;

    public PromotionPricingResponse quoteNormalSale(PromotionPricingRequest request) {
        Set<String> variantIds = request.getItems().stream()
                .map(PromotionPricingRequest.Item::getVariantId)
                .collect(Collectors.toSet());
        Map<String, PromotionItem> bestPromotionItemByVariant =
                selectBestItems(promotionService.getBestActivePromotionsForVariants(variantIds));

        BigDecimal totalBefore = BigDecimal.ZERO;
        BigDecimal totalAfter = BigDecimal.ZERO;
        List<PromotionPricingResponse.ItemPricing> itemPricings = request.getItems().stream()
                .map(item -> toItemPricing(item, bestPromotionItemByVariant.get(item.getVariantId())))
                .toList();

        for (PromotionPricingResponse.ItemPricing itemPricing : itemPricings) {
            totalBefore = totalBefore.add(itemPricing.getLineTotalBeforeDiscount());
            totalAfter = totalAfter.add(itemPricing.getLineTotalAfterDiscount());
        }

        return PromotionPricingResponse.builder()
                .totalBeforeDiscount(totalBefore)
                .totalAfterDiscount(totalAfter)
                .totalDiscount(totalBefore.subtract(totalAfter))
                .items(itemPricings)
                .build();
    }

    private Map<String, PromotionItem> selectBestItems(List<Promotion> promotions) {
        Map<String, PromotionItem> selected = new HashMap<>();
        for (Promotion promotion : promotions) {
            for (PromotionItem item : promotion.getItems()) {
                PromotionItem existing = selected.get(item.getVariantId());
                if (existing == null || item.getPromotionalPrice().compareTo(existing.getPromotionalPrice()) < 0) {
                    selected.put(item.getVariantId(), item);
                }
            }
        }
        return selected;
    }

    private PromotionPricingResponse.ItemPricing toItemPricing(
            PromotionPricingRequest.Item item, PromotionItem promotionItem) {
        BigDecimal unitPrice = item.getUnitPrice();
        BigDecimal finalUnitPrice = promotionItem == null ? unitPrice : promotionItem.getPromotionalPrice();
        BigDecimal discountPerUnit = unitPrice.subtract(finalUnitPrice).max(BigDecimal.ZERO);

        return PromotionPricingResponse.ItemPricing.builder()
                .productId(item.getProductId())
                .variantId(item.getVariantId())
                .quantity(item.getQuantity())
                .promotionId(
                        promotionItem == null
                                ? null
                                : promotionItem.getPromotion().getPromotionId())
                .promotionItemId(promotionItem == null ? null : promotionItem.getPromotionItemId())
                .unitPrice(unitPrice)
                .finalUnitPrice(finalUnitPrice)
                .discountPerUnit(discountPerUnit)
                .lineTotalBeforeDiscount(unitPrice.multiply(BigDecimal.valueOf(item.getQuantity())))
                .lineTotalAfterDiscount(finalUnitPrice.multiply(BigDecimal.valueOf(item.getQuantity())))
                .build();
    }
}
