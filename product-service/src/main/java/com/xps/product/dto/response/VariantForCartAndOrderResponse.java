package com.xps.product.dto.response;

import java.math.BigDecimal;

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
    Boolean onPromotion;
    Integer stockQuantity;
    String sku;
    String variantImage;
}
