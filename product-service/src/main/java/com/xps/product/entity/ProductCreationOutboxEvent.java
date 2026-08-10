package com.xps.product.entity;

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
        name = "product_creation_outbox",
        uniqueConstraints = @UniqueConstraint(name = "uk_product_creation_outbox_product", columnNames = "product_id"))
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductCreationOutboxEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(name = "product_id", nullable = false, updatable = false, length = 64)
    String productId;

    @Column(nullable = false, columnDefinition = "text")
    String payload;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    ProductCreationOutboxStatus status;

    @Column(nullable = false)
    int attempts;

    @Column(nullable = false)
    Instant nextAttemptAt;

    Instant lockedAt;
    Instant sentAt;

    @Column(length = 2000)
    String lastError;

    @Column(nullable = false, updatable = false)
    Instant createdAt;

    @Column(nullable = false)
    Instant updatedAt;

    @Version
    long version;
}
