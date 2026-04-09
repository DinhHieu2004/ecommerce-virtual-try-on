package com.xps.product.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductDisplayResponse {
    String productId;
    String productName;
    String imageUrl;
    BigDecimal priceFrom;
    BigDecimal originalPriceFrom;
    Boolean onPromotion;
    String promotionType;
    String discountType;
    BigDecimal discountValue;
    Instant promotionStartTime;
    Instant promotionEndTime;
    String promotionStatus;
    Integer ratingCount;
    BigDecimal ratingAverage;
}
