package com.xps.order.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class BaseOrderPricing implements OrderPricingComponent {
    private final BigDecimal totalPrice;

    public BaseOrderPricing(BigDecimal totalPrice) {
        this.totalPrice = normalize(totalPrice);
    }

    @Override
    public BigDecimal getTotalPrice() {
        return totalPrice;
    }

    private BigDecimal normalize(BigDecimal value) {
        return value == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : value.setScale(2, RoundingMode.HALF_UP);
    }
}
