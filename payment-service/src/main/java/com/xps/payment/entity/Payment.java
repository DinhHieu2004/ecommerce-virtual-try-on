package com.xps.payment.entity;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Entity
@Table(
        name = "payments",
        uniqueConstraints = {
            @UniqueConstraint(name = "uk_payment_order", columnNames = "order_id"),
            @UniqueConstraint(name = "uk_payment_code", columnNames = "payment_code"),
            @UniqueConstraint(name = "uk_payment_gateway_transaction", columnNames = "gateway_transaction_id")
        })
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String paymentId;

    @Column(name = "order_id", nullable = false, updatable = false, length = 64)
    String orderId;

    @Column(nullable = false, updatable = false, length = 64)
    String userId;

    @Column(nullable = false, precision = 19, scale = 2)
    BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    PaymentStatus paymentStatus;

    @Column(name = "payment_code", nullable = false, length = 64)
    String paymentCode;

    @Column(name = "gateway_transaction_id", length = 128)
    String gatewayTransactionId;

    @Column(columnDefinition = "TEXT")
    String paymentUrl;

    String returnUrl;
    String cancelUrl;
    String description;
    String refundReason;

    @Column(nullable = false, updatable = false)
    Instant createdAt;

    @Column(nullable = false)
    Instant updatedAt;

    Instant paidAt;
    Instant refundedAt;

    @Version
    long version;
}
