package com.xps.order.dto.requests;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderItemRequest {
    String productId;
    String variantId;
    Integer quantity;
    String shopId;
    String shopName;
    String productName;
    String productImage;
    String skuCode;
}
