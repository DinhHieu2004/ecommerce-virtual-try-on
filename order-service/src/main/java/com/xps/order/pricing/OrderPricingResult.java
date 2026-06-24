package com.xps.order.pricing;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OrderPricingResult {
    BigDecimal basePrice;
    BigDecimal siteWideDiscountAmount;
    BigDecimal voucherDiscountAmount;
    BigDecimal totalDiscountAmount;
    BigDecimal finalPrice;
    OrderPricingComponent component;
}
