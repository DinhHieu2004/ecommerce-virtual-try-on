package com.xps.product.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductResponse {
    String productId;
    String shopId;
    String userId;
    CategoryResponse category;
    BrandResponse brand;
    String productName;
    String description;
    String gtin;
    String originCountry;
    String warrantyType;
    String warrantyPeriod;
    LocalDate manufacturingDate;
    ProductStatusResponse status;
    Boolean isPreorder;
    Integer preorderDays;
    Integer ratingCount;
    BigDecimal ratingAverage;
    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;

    List<ProductAttributeResponse> attributes;
    List<ProductClassificationResponse> classifications;
    List<ProductImageResponse> images;
    List<ProductVariantResponse> variants;
    ProductShippingResponse shipping;
    List<ShippingProviderResponse> shippingProviders;
}
