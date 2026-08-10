package com.xps.marketing.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;

import org.hibernate.annotations.Check;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@Entity
@Check(constraints = "quantity > 0")
@Table(
        name = "flash_sale_purchases",
        uniqueConstraints = {
            @UniqueConstraint(name = "uk_flash_sale_purchase_idempotency", columnNames = "idempotency_key")
        })
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FlashSalePurchase {
    @Id
    String purchaseId;

    @Column(nullable = false, length = 100)
    String promotionId;

    @Column(nullable = false, length = 100)
    String promotionItemId;

    @Column(nullable = false, length = 100)
    String userId;

    @Column(nullable = false)
    Integer quantity;

    @Column(name = "idempotency_key", nullable = false, length = 150)
    String idempotencyKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    FlashSalePurchaseStatus status;

    @Column(length = 500)
    String failureReason;

    @Column(nullable = false)
    Instant requestedAt;

    Instant processedAt;

    @Version
    long version;

    @PrePersist
    void beforeInsert() {
        if (purchaseId == null) {
            purchaseId = UUID.randomUUID().toString();
        }
        if (requestedAt == null) {
            requestedAt = Instant.now();
        }
        if (status == null) {
            status = FlashSalePurchaseStatus.PENDING;
        }
    }
}
