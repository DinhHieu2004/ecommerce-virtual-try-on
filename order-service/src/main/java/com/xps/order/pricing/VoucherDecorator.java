package com.xps.order.pricing;

import com.xps.order.pricing.strategy.DiscountStrategy;

public class VoucherDecorator extends OrderPricingDecorator {
    public VoucherDecorator(OrderPricingComponent delegate, DiscountStrategy discountStrategy) {
        super(delegate, discountStrategy);
    }
}
