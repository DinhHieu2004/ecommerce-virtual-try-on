package com.xps.product.dto.response;

import java.time.OffsetDateTime;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductAttributeResponse {
    String attributeId;
    String attributeName;
    String attributeValue;
    OffsetDateTime createdAt;
}
