package com.xps.payment.kafka.dto;

import java.time.Instant;

public record PaymentRefundCompletedEvent(String issueType, String issueId, String orderId, Instant completedAt) {}
