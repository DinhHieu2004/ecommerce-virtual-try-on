package com.xps.order.pricing.strategy;

import java.math.BigDecimal;

public interface DiscountStrategy {
    /**
     * Returns the discount amount that should be subtracted from the current price.
     */
    BigDecimal calculate(BigDecimal currentPrice);
}
