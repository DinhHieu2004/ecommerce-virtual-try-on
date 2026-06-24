package com.xps.order.dto.payment;

import java.math.BigDecimal;

import com.xps.order.entity.PaymentMethod;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CreatePaymentRequest {
    String orderId;
    String userId;
    PaymentMethod paymentMethod;
    BigDecimal amount;
    String description;
    String returnUrl;
    String cancelUrl;
    String ipAddress;
}
