package com.xps.order.services;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.xps.order.dto.request.PromotionPricingRequest;
import com.xps.order.dto.response.PromotionPricingResponse;
import com.xps.order.entity.VariantPromotionMirror;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionPricingService {
    VariantPromotionMirrorService variantPromotionMirrorService;

    public Map<String, PromotionPricingResponse.ItemPricing> quoteByVariantId(PromotionPricingRequest request) {
        if (request == null || request.getItems() == null || request.getItems().isEmpty()) {
            return Collections.emptyMap();
        }

        Map<String, VariantPromotionMirror> bestPromotionByVariantId =
                variantPromotionMirrorService.findBestActivePromotionByVariantIds(request.getItems().stream()
                        .map(PromotionPricingRequest.Item::getVariantId)
                        .toList());

        return request.getItems().stream()
                .map(item -> toItemPricing(item, bestPromotionByVariantId.get(item.getVariantId())))
                .collect(Collectors.toMap(
                        item -> item.getVariantId() + ":" + item.getQuantity(),
                        Function.identity(),
                        (left, right) -> left));
    }

    private PromotionPricingResponse.ItemPricing toItemPricing(
            PromotionPricingRequest.Item item, VariantPromotionMirror mirror) {
        BigDecimal unitPrice = item.getUnitPrice();
        BigDecimal finalUnitPrice =
                mirror != null && mirror.getPromotionalPrice() != null ? mirror.getPromotionalPrice() : unitPrice;
        BigDecimal discountPerUnit = unitPrice.subtract(finalUnitPrice).max(BigDecimal.ZERO);

        return PromotionPricingResponse.ItemPricing.builder()
                .productId(item.getProductId())
                .variantId(item.getVariantId())
                .quantity(item.getQuantity())
                .promotionId(mirror == null ? null : mirror.getPromotionId())
                .promotionItemId(mirror == null ? null : mirror.getPromotionItemId())
                .promotionType(mirror == null ? null : mirror.getPromotionType())
                .discountType(mirror == null ? null : mirror.getDiscountType())
                .discountValue(mirror == null ? null : mirror.getDiscountValue())
                .unitPrice(unitPrice)
                .finalUnitPrice(finalUnitPrice)
                .discountPerUnit(discountPerUnit)
                .lineTotalBeforeDiscount(unitPrice.multiply(BigDecimal.valueOf(item.getQuantity())))
                .lineTotalAfterDiscount(finalUnitPrice.multiply(BigDecimal.valueOf(item.getQuantity())))
                .startTime(mirror == null ? null : mirror.getStartTime())
                .endTime(mirror == null ? null : mirror.getEndTime())
                .status(mirror == null ? null : mirror.getStatus())
                .stockLimit(mirror == null ? null : mirror.getStockLimit())
                .availableStock(mirror == null ? null : mirror.getAvailableStock())
                .perUserLimit(mirror == null ? null : mirror.getPerUserLimit())
                .build();
    }
}
