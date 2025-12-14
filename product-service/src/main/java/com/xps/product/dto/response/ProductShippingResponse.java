package com.xps.product.dto.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductShippingResponse {
    String shippingId;
    BigDecimal packageLength;
    BigDecimal packageWidth;
    BigDecimal packageHeight;
    Integer packageWeight;
    OffsetDateTime createdAt;
}
