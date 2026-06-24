package com.xps.order.dto.responses;

import java.math.BigDecimal;
import java.time.Instant;

import com.xps.order.entity.PaymentMethod;
import com.xps.order.entity.PaymentStatus;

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
public class AdminOrderSummaryResponse {
    String orderId;
    String userId;
    String status;
    String paymentId;
    String paymentUrl;
    PaymentMethod paymentMethod;
    PaymentStatus paymentStatus;
    Instant paymentCompletedAt;
    String paymentTransactionId;
    Instant createdAt;
    Instant completedAt;
    Instant refundedAt;
    boolean refundCompleted;
    BigDecimal totalAmount;
    BigDecimal totalPrice;
}
