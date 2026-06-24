package com.xps.payment.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

import com.xps.payment.entity.PaymentMethod;
import com.xps.payment.entity.PaymentStatus;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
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
