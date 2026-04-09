package com.xps.order.dto.responses;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderSummaryResponse {
    String orderId;
    String status;
    Instant createdAt;
    List<OrderItemSummaryResponse> items;
    BigDecimal totalAmount;
    BigDecimal totalPrice;
}
