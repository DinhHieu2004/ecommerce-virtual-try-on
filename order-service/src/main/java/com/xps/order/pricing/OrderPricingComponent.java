package com.xps.order.pricing;

import java.math.BigDecimal;

public interface OrderPricingComponent {
    BigDecimal getTotalPrice();
}
