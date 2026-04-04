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
public class OrderResponse {
    String orderId;
    ReceiverInfoResponse receiverInfoResponse;
    String status;
    String userId;
    Instant createdAt;
    List<OrderItemResponse> items;
    BigDecimal totalAmount;
    BigDecimal totalPrice;
}
