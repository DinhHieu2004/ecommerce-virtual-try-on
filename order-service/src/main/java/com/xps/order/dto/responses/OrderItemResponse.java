package com.xps.order.dto.responses;

import java.math.BigDecimal;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderItemResponse {
    String orderItemId;
    String productId;
    String productName;
    String productImage;
    String shopId;
    String shopName;
    String skuCode;
    String variantInfo;
    BigDecimal unitPrice;
    Integer quantity;
    BigDecimal subtotal;
    BigDecimal discountAmount;
    BigDecimal finalPrice;
}
