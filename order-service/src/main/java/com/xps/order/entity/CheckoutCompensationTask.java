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
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@Entity
@Table(
        name = "checkout_compensation_tasks",
        uniqueConstraints =
                @UniqueConstraint(
                        name = "uk_checkout_compensation_saga_order_type",
                        columnNames = {"saga_id", "order_id", "type"}))
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CheckoutCompensationTask {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(name = "order_id", nullable = false, length = 64)
    String orderId;

    @Column(name = "saga_id", length = 36)
    String sagaId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    CheckoutCompensationType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    CheckoutCompensationStatus status;

    @Column(nullable = false)
    int attempts;

    @Column(nullable = false)
    Instant nextAttemptAt;

    Instant lockedAt;
    Instant completedAt;

    @Column(length = 2000)
    String lastError;

    @Column(nullable = false, updatable = false)
    Instant createdAt;

    @Column(nullable = false)
    Instant updatedAt;

    @Version
    long version;
}
