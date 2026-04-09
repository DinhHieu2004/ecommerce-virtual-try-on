package com.xps.promotion.kafka.dto;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FlashSalePurchaseEvent {
    String purchaseId;
    String promotionId;
    String promotionItemId;
    String userId;
    Integer quantity;
    String idempotencyKey;
}
