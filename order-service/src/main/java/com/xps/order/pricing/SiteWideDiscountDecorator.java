package com.xps.order.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;

import com.xps.order.pricing.strategy.DiscountStrategy;

public class SiteWideDiscountDecorator extends OrderPricingDecorator {
    private final BigDecimal eligibleAmount;

    public SiteWideDiscountDecorator(OrderPricingComponent delegate, DiscountStrategy discountStrategy) {
        this(delegate, discountStrategy, null);
    }

    public SiteWideDiscountDecorator(
            OrderPricingComponent delegate, DiscountStrategy discountStrategy, BigDecimal eligibleAmount) {
        super(delegate, discountStrategy);
        this.eligibleAmount = eligibleAmount;
    }

    @Override
    public BigDecimal getTotalPrice() {
        if (eligibleAmount == null) {
            return super.getTotalPrice();
        }

        BigDecimal currentPrice = normalize(delegate().getTotalPrice());
        BigDecimal eligiblePrice = normalize(eligibleAmount).min(currentPrice);
        BigDecimal discount = normalize(strategy().calculate(eligiblePrice));
        return currentPrice.subtract(discount).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }
}
