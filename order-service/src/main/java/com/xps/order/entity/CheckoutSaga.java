package com.xps.order.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "checkout_sagas")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CheckoutSaga {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String sagaId;

    @Column(name = "checkout_id", nullable = false, unique = true, length = 100)
    private String checkoutId;

    @Column(name = "user_id", nullable = false, length = 64)
    private String userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private CheckoutSagaState state;

    @Column(name = "stock_reserved", nullable = false)
    private boolean stockReserved;

    @Column(name = "voucher_reserved", nullable = false)
    private boolean voucherReserved;

    @Column(name = "payment_created", nullable = false)
    private boolean paymentCreated;

    @Column(name = "voucher_code", length = 100)
    private String voucherCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, length = 24)
    private PaymentMethod paymentMethod;

    @Column(name = "return_url", columnDefinition = "TEXT")
    private String returnUrl;

    @Column(name = "cancel_url", columnDefinition = "TEXT")
    private String cancelUrl;

    @Column(name = "ip_address", length = 64)
    private String ipAddress;

    @Column(name = "failure_code", length = 100)
    private String failureCode;

    @Column(name = "last_error", length = 2000)
    private String lastError;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    private long version;
}
