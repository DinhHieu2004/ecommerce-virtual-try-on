package com.xps.promotion.dto.response;

import java.time.Instant;

import com.xps.promotion.entity.FlashSalePurchaseStatus;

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
public class FlashSalePurchaseResponse {
    String purchaseId;
    String promotionId;
    String promotionItemId;
    String userId;
    Integer quantity;
    String idempotencyKey;
    FlashSalePurchaseStatus status;
    String failureReason;
    Instant requestedAt;
    Instant processedAt;
}
