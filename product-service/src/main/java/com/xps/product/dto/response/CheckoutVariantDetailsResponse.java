package com.xps.product.dto.response;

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
public class CheckoutVariantDetailsResponse {
    String variantId;
    String productId;
    String shopId;
    String productName;
    String skuCode;
    String productImage;
    BigDecimal price;
    Boolean active;
}
