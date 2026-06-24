package com.xps.order.dto.payment;

import java.math.BigDecimal;
import java.time.Instant;

import com.xps.order.entity.PaymentMethod;
import com.xps.order.entity.PaymentStatus;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PaymentResponse {
    String paymentId;
    String orderId;
    String userId;
    BigDecimal amount;
    PaymentMethod paymentMethod;
    PaymentStatus paymentStatus;
    String paymentCode;
    String paymentUrl;
    String gatewayTransactionId;
    String description;
    String refundReason;
    Instant createdAt;
    Instant updatedAt;
    Instant paidAt;
    Instant refundedAt;
}
