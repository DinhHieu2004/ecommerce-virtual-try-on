package com.xps.marketing.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.xps.marketing.entity.DiscountType;
import com.xps.marketing.entity.PromotionStatus;
import com.xps.marketing.entity.PromotionType;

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
public class PromotionResponse {
    String promotionId;
    String name;
    String description;
    PromotionType type;
    DiscountType discountType;
    BigDecimal discountValue;
    Instant startTime;
    Instant endTime;
    PromotionStatus status;
    Integer perUserLimit;
    Boolean flashSalePreloaded;
    List<PromotionItemResponse> items;
}
