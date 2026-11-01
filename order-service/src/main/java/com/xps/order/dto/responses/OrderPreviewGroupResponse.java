package com.xps.order.dto.responses;

import java.math.BigDecimal;
import java.util.List;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderPreviewGroupResponse {
    String shopId;
    String shopName;
    BigDecimal totalAmount;
    BigDecimal totalDiscount;
    BigDecimal itemDiscountAmount;
    BigDecimal orderLevelDiscountAmount;
    BigDecimal siteWideDiscountAmount;
    BigDecimal voucherDiscountAmount;
    BigDecimal totalPrice;
    List<OrderPreviewItemResponse> items;
}
