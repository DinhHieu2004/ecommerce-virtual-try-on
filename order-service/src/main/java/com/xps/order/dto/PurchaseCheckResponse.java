package com.xps.order.dto;

import java.time.Instant;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PurchaseCheckResponse {
    boolean purchased;
    String orderItemId;
    String orderId;
    String productId;
    String shopId;
    Instant purchasedAt;
}
