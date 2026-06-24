package com.xps.order.pricing.strategy;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class PercentageDiscountStrategy implements DiscountStrategy {
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final BigDecimal percentage;
    private final BigDecimal maxDiscountAmount;

    public PercentageDiscountStrategy(BigDecimal percentage, BigDecimal maxDiscountAmount) {
        this.percentage = normalize(percentage);
        this.maxDiscountAmount = normalizeNullable(maxDiscountAmount);
    }

    @Override
    public BigDecimal calculate(BigDecimal currentPrice) {
        BigDecimal safeCurrentPrice = normalize(currentPrice);
        if (safeCurrentPrice.signum() <= 0 || percentage.signum() <= 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal discount = safeCurrentPrice.multiply(percentage).divide(HUNDRED, 2, RoundingMode.HALF_UP);

        if (maxDiscountAmount != null && maxDiscountAmount.signum() > 0) {
            discount = discount.min(maxDiscountAmount);
        }

        return clampToPrice(discount, safeCurrentPrice);
    }

    private BigDecimal clampToPrice(BigDecimal discount, BigDecimal currentPrice) {
        BigDecimal safeDiscount = normalize(discount);
        return safeDiscount.min(currentPrice).setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal normalize(BigDecimal value) {
        return value == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : value.setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal normalizeNullable(BigDecimal value) {
        return value == null ? null : value.setScale(2, RoundingMode.HALF_UP);
    }
}
