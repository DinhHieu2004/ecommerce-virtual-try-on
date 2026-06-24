package com.xps.order.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;

import com.xps.order.pricing.strategy.DiscountStrategy;

public abstract class OrderPricingDecorator implements OrderPricingComponent {
    private final OrderPricingComponent delegate;
    private final DiscountStrategy discountStrategy;

    protected OrderPricingDecorator(OrderPricingComponent delegate, DiscountStrategy discountStrategy) {
        this.delegate = delegate;
        this.discountStrategy = discountStrategy;
    }

    protected OrderPricingComponent delegate() {
        return delegate;
    }

    protected DiscountStrategy strategy() {
        return discountStrategy;
    }

    protected BigDecimal normalize(BigDecimal value) {
        return value == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : value.setScale(2, RoundingMode.HALF_UP);
    }

    @Override
    public BigDecimal getTotalPrice() {
        BigDecimal currentPrice = normalize(delegate.getTotalPrice());
        BigDecimal discount = normalize(discountStrategy.calculate(currentPrice));
        return currentPrice.subtract(discount).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }
}
