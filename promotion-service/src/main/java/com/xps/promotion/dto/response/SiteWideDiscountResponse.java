package com.xps.promotion.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

import com.xps.promotion.entity.DiscountType;
import com.xps.promotion.entity.SiteWideDiscountStatus;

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
public class SiteWideDiscountResponse {
    String discountId;
    String code;
    String name;
    String description;
    DiscountType discountType;
    BigDecimal discountValue;
    Instant startTime;
    Instant endTime;
    SiteWideDiscountStatus status;
    Instant createdAt;
    Instant updatedAt;
}
