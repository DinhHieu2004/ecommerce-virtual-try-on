package com.xps.cart.entity;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(
        name = "carts",
        uniqueConstraints =
                @UniqueConstraint(
                        name = "uk_cart_user_status",
                        columnNames = {"user_id", "status"}),
        indexes = @Index(name = "idx_cart_user_status", columnList = "user_id,status"))
public class Cart {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String cartId;

    @Column(name = "user_id", nullable = false, length = 64)
    String userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    CartStatus status;

    @OneToMany(mappedBy = "cart", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    List<CartItem> items = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    OffsetDateTime createdAt;

    @Column(nullable = false)
    OffsetDateTime updatedAt;

    @Version
    long version;

    @PrePersist
    void onCreate() {
        createdAt = OffsetDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }
}
