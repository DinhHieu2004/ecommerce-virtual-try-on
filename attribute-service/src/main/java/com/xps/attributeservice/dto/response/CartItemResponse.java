package com.xps.attributeservice.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.OffsetDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CartItemResponse {
    String cartItemId;
    String productId;
    String variantId;
    Integer quantity;
    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;
}
