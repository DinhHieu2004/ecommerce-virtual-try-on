package com.xps.review.entity;

import java.time.Instant;

import jakarta.persistence.*;

import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Entity
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
@FieldDefaults(level = AccessLevel.PRIVATE)
@Table(
        name = "reviews",
        uniqueConstraints = {
            @UniqueConstraint(name = "uk_review_product_user", columnNames = {"product_id", "user_id"})
        },
        indexes = {
            @Index(name = "idx_review_product", columnList = "product_id"),
            @Index(name = "idx_review_user", columnList = "user_id")
        })
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(name = "product_id", nullable = false, length = 100)
    String productId;

    @Column(name = "shop_id", nullable = false, length = 100)
    String shopId;

    @Column(name = "user_id", nullable = false, length = 100)
    String userId;

    @Column(nullable = false)
    Integer rating;

    @Column(length = 1000)
    String comment;

    @Column(name = "created_at", nullable = false, updatable = false)
    Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    Instant updatedAt;

    @Version
    Long version;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = Instant.now();
    }
}
