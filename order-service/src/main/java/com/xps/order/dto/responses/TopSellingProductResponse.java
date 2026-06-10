package com.xps.order.dto.responses;

import java.math.BigDecimal;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class TopSellingProductResponse {
    String productId;
    String productName;
    String productImage;
    Long soldQuantity;
    BigDecimal revenue;
}
