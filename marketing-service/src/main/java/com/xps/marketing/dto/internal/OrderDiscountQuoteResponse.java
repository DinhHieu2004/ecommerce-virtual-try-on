package com.xps.marketing.dto.internal;

import java.math.BigDecimal;
import java.time.Instant;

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
public class OrderDiscountQuoteResponse {
    String discountId;
    String code;
    String name;
    String discountSource;
    String discountType;
    BigDecimal discountValue;
    Boolean stackableWithShopPromotions;
    BigDecimal maxDiscountAmount;
    BigDecimal minOrderValue;
    String status;
    Instant startTime;
    Instant endTime;
    boolean applicable;
    String reason;
}
