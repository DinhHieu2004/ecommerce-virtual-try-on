package com.xps.payment.kafka.dto;

import java.time.Instant;
import java.util.List;

public record OrderIssueEvent(
        String eventType,
        String issueId,
        String issueKind,
        String orderId,
        String orderItemId,
        String requesterId,
        String shopId,
        String status,
        String reason,
        String pickupAddress,
        String bankAccountNumber,
        String bankAccountName,
        String bankName,
        String note,
        List<String> evidenceUrls,
        boolean refundCompleted,
        Instant occurredAt) {}
