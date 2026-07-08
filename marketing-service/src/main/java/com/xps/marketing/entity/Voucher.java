package com.xps.marketing.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "vouchers")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Voucher {
    @Id
    String voucherId;

    @Column(nullable = false, unique = true, length = 50)
    String code;

    @Column(nullable = false, length = 200)
    String name;

    @Column(length = 1000)
    String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    DiscountType discountType;

    @Column(nullable = false, precision = 19, scale = 2)
    BigDecimal discountValue;

    @Column(precision = 19, scale = 2)
    BigDecimal minOrderValue;

    @Column(precision = 19, scale = 2)
    BigDecimal maxDiscountAmount;

    @Column
    Integer usageLimit;

    @Builder.Default
    @Column(nullable = false)
    Integer usedCount = 0;

    @Column(nullable = false)
    Integer perUserLimit;

    @Column(nullable = false)
    Instant startTime;

    @Column(nullable = false)
    Instant endTime;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    VoucherStatus status;

    @Column(nullable = false)
    Instant createdAt;

    @Column(nullable = false)
    Instant updatedAt;

    @PrePersist
    void beforeInsert() {
        Instant now = Instant.now();
        if (voucherId == null) {
            voucherId = UUID.randomUUID().toString();
        }
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
        if (usedCount == null) {
            usedCount = 0;
        }
        if (perUserLimit == null || perUserLimit <= 0) {
            perUserLimit = 1;
        }
        if (status == null) {
            status = VoucherStatus.DRAFT;
        }
    }

    @PreUpdate
    void beforeUpdate() {
        updatedAt = Instant.now();
    }
}
