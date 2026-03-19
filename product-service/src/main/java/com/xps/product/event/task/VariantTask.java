package com.xps.product.event.task;

import java.util.List;
import java.util.Map;

import com.xps.product.dto.request.ProductVariantRequest;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VariantTask {
    String productId;
    List<ProductVariantRequest> variants;
    Map<String, String> variantImages;
}
