package com.xps.product.kafka.dto;

import java.util.List;

import lombok.*;

@Builder
public record OrderEvent(String orderId, List<Item> items) {
    public record Item(String productId, String variantId, Integer quantity) {}
}
