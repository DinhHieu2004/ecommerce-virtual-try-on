package com.xps.product.dto.request;

import java.time.LocalDate;
import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductRequest {

    String shopId;
    String categoryId;
    String brandId;
    String productName;
    String description;
    String gtin;
    String originCountry;
    String warrantyType;
    String warrantyPeriod;
    LocalDate manufacturingDate;

    Boolean isPreorder;
    Integer preorderDays;

    List<ProductAttributeRequest> attributes;
    // List<ProductImageRequest> images;
    List<ProductClassificationRequest> classifications;

    List<ProductVariantRequest> variants;

    ProductShippingRequest shipping;
    List<String> shippingProviderIds;
}
