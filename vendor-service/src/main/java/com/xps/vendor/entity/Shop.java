package com.xps.vendor.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "shops", uniqueConstraints = @UniqueConstraint(name = "uk_shop_owner", columnNames = "owner_id"))
@org.hibernate.annotations.Check(constraints = "rating_count >= 0 and rating_total >= 0")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Shop {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String shopId;

    @Column(name = "owner_id", nullable = false)
    String ownerId;

    @Column(nullable = false)
    String name;

    String description;
    String avatar;
    String location;

    @Column(name = "rating_count")
    Integer ratingCount;

    @Column(name = "rating_total")
    Integer ratingTotal;

    @Column(name = "rating_average")
    java.math.BigDecimal ratingAverage;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    ShopStatus status;

    @Column(name = "created_at", updatable = false)
    LocalDateTime createdAt;

    @Column(name = "updated_at")
    LocalDateTime updatedAt;

    @Version
    long version;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        ratingCount = ratingCount == null ? 0 : ratingCount;
        ratingTotal = ratingTotal == null ? 0 : ratingTotal;
        ratingAverage = ratingAverage == null ? java.math.BigDecimal.ZERO : ratingAverage;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
