package com.xps.order.entity;

public enum CheckoutSagaState {
    STARTED,
    ORDERS_CREATED,
    STOCK_PENDING,
    STOCK_RESERVED,
    VOUCHER_RESERVED,
    PAYMENT_PENDING,
    CONFIRMED,
    COMPENSATING,
    COMPENSATED,
    FAILED,
    MANUAL_REVIEW
}
