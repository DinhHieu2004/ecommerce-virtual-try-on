package com.xps.marketing.dto.response;

import java.math.BigDecimal;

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
public class PromotionItemResponse {
    String promotionItemId;
    String productId;
    String variantId;
    BigDecimal originalPrice;
    BigDecimal promotionalPrice;
    Integer stockLimit;
    Integer soldQuantity;
    Integer availableStock;
}
