package com.xps.product.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
class VariantOptionResponse {
    String variantOptionId;
    ClassificationOptionResponse option;
}
