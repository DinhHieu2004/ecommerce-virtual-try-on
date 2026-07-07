package com.xps.product.kafka.dto;

import java.time.Instant;

import lombok.Builder;

@Builder
public record ReviewCreatedEvent(
        String reviewId,
        String productId,
        String shopId,
        String userId,
        Integer rating,
        String comment,
        Instant createdAt) {}
