package com.xps.product.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductVariantResponse {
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
    Boolean isActive;
    List<VariantOptionResponse> options;
    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;
}
