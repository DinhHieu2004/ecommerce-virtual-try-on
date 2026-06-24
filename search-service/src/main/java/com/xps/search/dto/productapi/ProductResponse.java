package com.xps.search.dto.productapi;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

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
@JsonIgnoreProperties(ignoreUnknown = true)
public class ProductResponse {
    String productId;
    String shopId;
    String userId;
    String productName;
    String description;
    CategoryResponse category;
    BrandResponse brand;
    String originCountry;
    Integer ratingCount;
    BigDecimal ratingAverage;
    OffsetDateTime updatedAt;
    List<ProductAttributeResponse> attributes;
    List<ProductImageResponse> images;
    List<ProductVariantResponse> variants;
}
