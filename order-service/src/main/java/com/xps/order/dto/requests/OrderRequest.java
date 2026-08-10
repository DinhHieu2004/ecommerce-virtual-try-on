package com.xps.order.dto.requests;

import java.util.List;

import com.xps.order.entity.PaymentMethod;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderRequest {

    List<OrderItemRequest> items;
    ReceiverInfoRequest receiverInfo;
    PaymentMethod paymentMethod;
    String returnUrl;
    String cancelUrl;
    String ipAddress;
    String voucherCode;
    String idempotencyKey;
}
