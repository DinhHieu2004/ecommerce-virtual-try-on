package com.xps.promotion.dto.request;

import jakarta.validation.constraints.Min;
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
public class FlashSalePurchaseRequest {
    @NotNull(message = "INVALID_KEY")
    @Min(value = 1, message = "QUANTITY_INVALID")
    Integer quantity;

    @NotBlank(message = "INVALID_KEY")
    String idempotencyKey;
}
