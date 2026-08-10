package com.xps.cart.entity;

import java.time.OffsetDateTime;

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
        name = "cart_items",
        uniqueConstraints =
                @UniqueConstraint(
                        name = "uk_cart_item_key",
                        columnNames = {"cart_id", "item_key"}))
@org.hibernate.annotations.Check(constraints = "quantity > 0")
public class CartItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String cartItemId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cart_id", nullable = false)
    Cart cart;

    @Column(nullable = false, length = 64)
    String productId;

    String variantId;

    @Column(name = "item_key", nullable = false, length = 140)
    String itemKey;

    @Column(nullable = false)
    Integer quantity;

    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;

    @PrePersist
    void onCreate() {
        if (itemKey == null) {
            itemKey = variantId == null || variantId.isBlank() ? productId : productId + ":" + variantId;
        }
        createdAt = OffsetDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }

    @Version
    long version;
}
