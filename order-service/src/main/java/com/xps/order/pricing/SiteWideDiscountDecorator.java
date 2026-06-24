package com.xps.order.pricing;

import com.xps.order.pricing.strategy.DiscountStrategy;

public class SiteWideDiscountDecorator extends OrderPricingDecorator {
    public SiteWideDiscountDecorator(OrderPricingComponent delegate, DiscountStrategy discountStrategy) {
        super(delegate, discountStrategy);
    }
}
