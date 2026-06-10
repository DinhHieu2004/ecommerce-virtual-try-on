package com.xps.search.dto.response;

import java.math.BigDecimal;
import java.util.Map;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductSearchResponse {
    String productId;
    String shopId;
    String name;
    String category;
    String brand;
    String location;
    String imageUrl;
    BigDecimal priceFrom;
    BigDecimal originalPriceFrom;
    Boolean onPromotion;
    String promotionType;
    Integer ratingCount;
    BigDecimal ratingAverage;
    Map<String, Object> attributes;
}
