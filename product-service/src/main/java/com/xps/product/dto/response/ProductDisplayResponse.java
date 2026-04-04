package com.xps.product.dto.response;

import java.math.BigDecimal;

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
    Integer ratingCount;
    BigDecimal ratingAverage;
}
