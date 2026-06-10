package com.xps.promotion.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

import com.xps.promotion.entity.DiscountType;
import com.xps.promotion.entity.VoucherStatus;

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
public class VoucherResponse {
    String voucherId;
    String code;
    String name;
    String description;
    DiscountType discountType;
    BigDecimal discountValue;
    BigDecimal minOrderValue;
    BigDecimal maxDiscountAmount;
    Integer usageLimit;
    Integer usedCount;
    Integer remainingUsage;
    Integer perUserLimit;
    Instant startTime;
    Instant endTime;
    VoucherStatus status;
    Instant createdAt;
    Instant updatedAt;
}
