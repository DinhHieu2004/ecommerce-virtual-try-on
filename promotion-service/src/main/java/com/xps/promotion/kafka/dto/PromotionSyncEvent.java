package com.xps.promotion.kafka.dto;

import java.math.BigDecimal;
import java.time.Instant;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PromotionSyncEvent {
    String eventId;
    String action;
    Instant occurredAt;

    String promotionId;
    String promotionItemId;
    String productId;
    String variantId;

    String name;
    String description;
    String promotionType;
    String discountType;
    BigDecimal discountValue;

    BigDecimal originalPrice;
    BigDecimal promotionalPrice;
    Integer stockLimit;
    Integer soldQuantity;
    Integer availableStock;
    Integer perUserLimit;

    Instant startTime;
    Instant endTime;
    String status;
    Boolean active;
}
