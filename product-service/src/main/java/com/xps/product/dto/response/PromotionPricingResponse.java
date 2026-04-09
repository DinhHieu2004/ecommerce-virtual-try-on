package com.xps.product.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PromotionPricingResponse {
    BigDecimal totalBeforeDiscount;
    BigDecimal totalAfterDiscount;
    BigDecimal totalDiscount;
    List<ItemPricing> items;

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @FieldDefaults(level = AccessLevel.PRIVATE)
    public static class ItemPricing {
        String productId;
        String variantId;
        Integer quantity;
        String promotionId;
        String promotionItemId;
        String promotionType;
        String discountType;
        BigDecimal discountValue;
        BigDecimal unitPrice;
        BigDecimal finalUnitPrice;
        BigDecimal discountPerUnit;
        BigDecimal lineTotalBeforeDiscount;
        BigDecimal lineTotalAfterDiscount;
        Instant startTime;
        Instant endTime;
        String status;
        Integer stockLimit;
        Integer availableStock;
        Integer perUserLimit;
    }
}
