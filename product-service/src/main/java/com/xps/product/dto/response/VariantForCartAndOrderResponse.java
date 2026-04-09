package com.xps.product.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VariantForCartAndOrderResponse {
    String variantId;
    BigDecimal price;
    BigDecimal originalPrice;
    String promotionId;
    String promotionItemId;
    String promotionType;
    String discountType;
    BigDecimal discountValue;
    Instant promotionStartTime;
    Instant promotionEndTime;
    String promotionStatus;
    Integer promotionStockLimit;
    Integer promotionAvailableStock;
    Integer promotionPerUserLimit;
    Boolean onPromotion;
    Integer stockQuantity;
    String sku;
    String variantImage;
}
