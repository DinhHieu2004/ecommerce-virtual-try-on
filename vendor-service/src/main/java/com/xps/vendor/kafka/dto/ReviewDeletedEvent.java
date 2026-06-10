package com.xps.vendor.kafka.dto;

import java.time.Instant;

public record ReviewDeletedEvent(
        String reviewId,
        String productId,
        String shopId,
        String userId,
        Integer rating,
        String comment,
        Instant deletedAt) {}
