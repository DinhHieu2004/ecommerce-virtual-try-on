package com.xps.promotion.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.xps.promotion.entity.DiscountType;
import com.xps.promotion.entity.PromotionStatus;
import com.xps.promotion.entity.PromotionType;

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
