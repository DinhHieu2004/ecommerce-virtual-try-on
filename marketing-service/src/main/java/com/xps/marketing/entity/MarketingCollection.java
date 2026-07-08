package com.xps.marketing.entity;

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
@Table(name = "marketing_collections")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class MarketingCollection {
    @Id
    String collectionId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    CollectionOwnerType ownerType;

    @Column(length = 100)
    String ownerId;

    @Column(nullable = false, length = 200)
    String title;

    @Column(length = 500)
    String subtitle;

    @Column(length = 1500)
    String description;

    @Column(length = 1000)
    String imageUrl;

    @Column(length = 1000)
    String targetUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    CollectionPlacement placement;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    CollectionStatus status;

    @Column(nullable = false)
    Integer sortOrder;

    @Column(length = 100)
    String createdBy;

    @Column(nullable = false)
    Instant createdAt;

    @Column(nullable = false)
    Instant updatedAt;

    @OneToMany(mappedBy = "collection", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    List<MarketingCollectionItem> items = new ArrayList<>();

    @PrePersist
    void beforeInsert() {
        Instant now = Instant.now();
        if (collectionId == null) {
            collectionId = UUID.randomUUID().toString();
        }
        if (status == null) {
            status = CollectionStatus.DRAFT;
        }
        if (sortOrder == null) {
            sortOrder = 0;
        }
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    void beforeUpdate() {
        updatedAt = Instant.now();
    }
}
