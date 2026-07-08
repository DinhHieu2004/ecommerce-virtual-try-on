package com.xps.marketing.dto.request;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import com.xps.marketing.entity.DiscountType;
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
public class PromotionUpsertRequest {
    @NotNull(message = "INVALID_KEY")
    PromotionType type;

    @NotNull(message = "INVALID_KEY")
    DiscountType discountType;

    @NotNull(message = "INVALID_KEY")
    @DecimalMin(value = "0.0", inclusive = false, message = "INVALID_KEY")
    BigDecimal discountValue;

    @NotNull(message = "INVALID_KEY")
    Instant startTime;

    @NotNull(message = "INVALID_KEY")
    Instant endTime;

    @NotBlank(message = "INVALID_KEY")
    String name;

    String description;
    Integer perUserLimit;

    @Valid
    @NotEmpty(message = "INVALID_KEY")
    List<PromotionItemRequest> items;
}
