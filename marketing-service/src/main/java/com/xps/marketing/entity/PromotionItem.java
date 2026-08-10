package com.xps.marketing.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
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
@Check(
        constraints =
                "sold_quantity >= 0 and (stock_limit is null or stock_limit > 0) and original_price >= 0 and promotional_price >= 0")
@Table(name = "promotion_items")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PromotionItem {
    @Id
    String promotionItemId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "promotion_id", nullable = false)
    Promotion promotion;

    @Column(nullable = false, length = 100)
    String productId;

    @Column(nullable = false, length = 100)
    String variantId;

    @Column(nullable = false, precision = 19, scale = 2)
    BigDecimal originalPrice;

    @Column(nullable = false, precision = 19, scale = 2)
    BigDecimal promotionalPrice;

    @Column(name = "stock_limit")
    Integer stockLimit;

    @Column(name = "sold_quantity", nullable = false)
    Integer soldQuantity;

    @Column(nullable = false)
    Instant createdAt;

    @Version
    long version;

    @PrePersist
    void beforeInsert() {
        if (promotionItemId == null) {
            promotionItemId = UUID.randomUUID().toString();
        }
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (soldQuantity == null) {
            soldQuantity = 0;
        }
    }
}
