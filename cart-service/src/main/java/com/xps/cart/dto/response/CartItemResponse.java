package com.xps.cart.dto.response;

import java.time.OffsetDateTime;

import lombok.*;
import lombok.experimental.FieldDefaults;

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
