package com.xps.marketing.dto.request;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import com.xps.marketing.entity.DiscountType;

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
public class VoucherUpsertRequest {
    @NotBlank(message = "INVALID_KEY")
    String code;

    @NotBlank(message = "INVALID_KEY")
    String name;

    String description;

    @NotNull(message = "INVALID_KEY")
    DiscountType discountType;

    @NotNull(message = "INVALID_KEY")
    @DecimalMin(value = "0.0", inclusive = false, message = "INVALID_KEY")
    BigDecimal discountValue;

    BigDecimal minOrderValue;
    BigDecimal maxDiscountAmount;
    Integer usageLimit;
    Integer perUserLimit;

    @NotNull(message = "INVALID_KEY")
    Instant startTime;

    @NotNull(message = "INVALID_KEY")
    Instant endTime;
}
