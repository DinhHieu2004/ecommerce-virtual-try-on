package com.xps.order.dto.requests;

import com.xps.order.entity.PaymentMethod;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CheckoutOrderRequest {
    OrderRequest order;
    PaymentMethod paymentMethod;
    String returnUrl;
    String cancelUrl;
    String ipAddress;
}
