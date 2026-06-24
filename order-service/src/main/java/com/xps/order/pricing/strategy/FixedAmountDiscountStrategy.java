package com.xps.order.pricing.strategy;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class FixedAmountDiscountStrategy implements DiscountStrategy {
    private final BigDecimal fixedAmount;

    public FixedAmountDiscountStrategy(BigDecimal fixedAmount) {
        this.fixedAmount = fixedAmount == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : fixedAmount.setScale(2, RoundingMode.HALF_UP);
    }

    @Override
    public BigDecimal calculate(BigDecimal currentPrice) {
        BigDecimal safeCurrentPrice = normalize(currentPrice);
        if (safeCurrentPrice.signum() <= 0 || fixedAmount.signum() <= 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return fixedAmount.min(safeCurrentPrice).setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal normalize(BigDecimal value) {
        return value == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : value.setScale(2, RoundingMode.HALF_UP);
    }
}
