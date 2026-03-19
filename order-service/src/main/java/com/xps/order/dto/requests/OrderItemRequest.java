package com.xps.order.dto.requests;

import java.math.BigDecimal;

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

    // Enrichment fields provided by frontend
    String productName;
    String productImage;
    BigDecimal unitPrice;
    String skuCode;
}
