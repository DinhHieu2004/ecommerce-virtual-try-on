package com.xps.product.dto.response;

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
public class PurchaseCheckResponse {
    boolean purchased;
    String orderItemId;
    String orderId;
    String productId;
    String shopId;
    java.time.Instant purchasedAt;
}
