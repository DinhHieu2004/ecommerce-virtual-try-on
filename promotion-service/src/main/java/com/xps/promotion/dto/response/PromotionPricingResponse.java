package com.xps.promotion.dto.response;

import java.math.BigDecimal;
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
        BigDecimal unitPrice;
        BigDecimal finalUnitPrice;
        BigDecimal discountPerUnit;
        BigDecimal lineTotalBeforeDiscount;
        BigDecimal lineTotalAfterDiscount;
    }
}
