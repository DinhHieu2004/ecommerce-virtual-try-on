package com.xps.order.dto.responses;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderItemSummaryResponse {
    String productId;
    String productName;
    String productImage;
    String shopName;
    String shopId;
    String variantInfo;
    Integer quantity;
    BigDecimal finalPrice;
}
