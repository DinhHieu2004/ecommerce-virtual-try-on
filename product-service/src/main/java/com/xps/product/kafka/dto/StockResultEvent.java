package com.xps.product.kafka.dto;

import java.time.Instant;

import lombok.Builder;

@Builder
public record StockResultEvent(
        String orderId, String productId, Integer quantity, StockStatus status, Instant processedAt) {}
