package com.xps.order.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "checkout_saga_orders",
        uniqueConstraints = {
            @UniqueConstraint(
                    name = "uk_checkout_saga_order",
                    columnNames = {"saga_id", "order_id"}),
            @UniqueConstraint(name = "uk_checkout_saga_order_id", columnNames = "order_id")
        })
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CheckoutSagaOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "saga_id", nullable = false, length = 36)
    private String sagaId;

    @Column(name = "order_id", nullable = false, length = 64)
    private String orderId;

    @Column(name = "stock_reserved", nullable = false)
    private boolean stockReserved;

    @Column(name = "voucher_reserved", nullable = false)
    private boolean voucherReserved;

    @Column(name = "payment_created", nullable = false)
    private boolean paymentCreated;

    @Column(name = "payment_completed", nullable = false)
    private boolean paymentCompleted;
}
