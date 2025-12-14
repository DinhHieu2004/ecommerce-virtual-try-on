package com.xps.product.dto.request;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductShippingRequest {
    @NotNull(message = "Package length is required")
    @DecimalMin(value = "0.0", message = "Package length must be positive")
    BigDecimal packageLength;

    @NotNull(message = "Package width is required")
    @DecimalMin(value = "0.0", message = "Package width must be positive")
    BigDecimal packageWidth;

    @NotNull(message = "Package height is required")
    @DecimalMin(value = "0.0", message = "Package height must be positive")
    BigDecimal packageHeight;

    @NotNull(message = "Package weight is required")
    @Min(value = 1, message = "Package weight must be positive")
    Integer packageWeight;
}
