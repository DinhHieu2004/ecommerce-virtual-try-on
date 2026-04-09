package com.xps.product.kafka.dto;

import java.time.Instant;

public record ReviewUpdatedEvent(
        String reviewId,
        String productId,
        String shopId,
        String userId,
        Integer oldRating,
        Integer newRating,
        String oldComment,
        String newComment,
        Instant updatedAt) {}
