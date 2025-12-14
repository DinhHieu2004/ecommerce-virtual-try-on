package com.xps.product.dto.request;

import java.math.BigDecimal;
import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductVariantRequest {
    String sku;
    BigDecimal price;
    Integer stockQuantity;
    String variantImage;
    List<VariantOptionRequest> options;
}
