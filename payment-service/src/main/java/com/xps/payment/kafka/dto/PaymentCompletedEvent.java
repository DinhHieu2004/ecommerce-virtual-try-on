package com.xps.payment.kafka.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record PaymentCompletedEvent(
        String paymentId,
        String orderId,
        String userId,
        String paymentMethod,
        BigDecimal amount,
        String transactionId,
        Instant completedAt) {}
