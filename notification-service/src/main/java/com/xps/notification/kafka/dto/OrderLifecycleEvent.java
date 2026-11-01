package com.xps.notification.kafka.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderLifecycleEvent(
        String eventId,
        String eventType,
        int eventVersion,
        String orderId,
        String checkoutId,
        String userId,
        String shopId,
        String recipientEmail,
        String status,
        BigDecimal totalPrice,
        List<PurchasedItem> items,
        Instant occurredAt) {

    public record PurchasedItem(String productId, String variantId, int quantity) {}
}
