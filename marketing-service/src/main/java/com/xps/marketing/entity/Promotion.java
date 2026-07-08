package com.xps.marketing.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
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
@Table(name = "promotions")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Promotion {
    @Id
    String promotionId;

    @Column(nullable = false, length = 200)
    String name;

    @Column(length = 1000)
    String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    PromotionType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    DiscountType discountType;

    @Column(nullable = false, precision = 19, scale = 2)
    BigDecimal discountValue;

    @Column(nullable = false)
    Instant startTime;

    @Column(nullable = false)
    Instant endTime;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    PromotionStatus status;

    @Column(nullable = false)
    Integer perUserLimit;

    @Column(nullable = false)
    boolean flashSalePreloaded;

    @Column(nullable = false)
    Instant createdAt;

    @Column(nullable = false)
    Instant updatedAt;

    @OneToMany(mappedBy = "promotion", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    List<PromotionItem> items = new ArrayList<>();

    @PrePersist
    void beforeInsert() {
        Instant now = Instant.now();
        if (promotionId == null) {
            promotionId = UUID.randomUUID().toString();
        }
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
        if (perUserLimit == null || perUserLimit <= 0) {
            perUserLimit = 1;
        }
        if (status == null) {
            status = PromotionStatus.DRAFT;
        }
    }

    @PreUpdate
    void beforeUpdate() {
        updatedAt = Instant.now();
    }
}
