package com.xps.order.dto.responses;

import java.math.BigDecimal;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderPreviewItemResponse {
    String productId;
    String productName;
    String productImage;
    String shopId;
    String shopName;
    String skuCode;
    String variantId;
    BigDecimal unitPrice;
    Integer quantity;
    BigDecimal subtotal;
    BigDecimal discountAmount;
    BigDecimal finalPrice;
}
