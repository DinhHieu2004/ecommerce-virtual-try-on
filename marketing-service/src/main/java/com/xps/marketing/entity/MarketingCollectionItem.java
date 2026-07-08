package com.xps.marketing.entity;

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

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "marketing_collection_items")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class MarketingCollectionItem {
    @Id
    String itemId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "collection_id", nullable = false)
    MarketingCollection collection;

    @Column(nullable = false, length = 100)
    String productId;

    @Column(length = 100)
    String shopId;

    @Column(nullable = false)
    Integer sortOrder;

    @Column(nullable = false)
    Instant createdAt;

    @PrePersist
    void beforeInsert() {
        if (itemId == null) {
            itemId = UUID.randomUUID().toString();
        }
        if (sortOrder == null) {
            sortOrder = 0;
        }
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }
}
