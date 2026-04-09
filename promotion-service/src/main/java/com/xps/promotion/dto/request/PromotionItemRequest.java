package com.xps.promotion.dto.request;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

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
public class PromotionItemRequest {
    @NotBlank(message = "INVALID_KEY")
    String productId;

    @NotBlank(message = "INVALID_KEY")
    String variantId;

    @NotNull(message = "INVALID_KEY")
    @DecimalMin(value = "0.0", inclusive = false, message = "INVALID_KEY")
    BigDecimal originalPrice;

    Integer stockLimit;
}
