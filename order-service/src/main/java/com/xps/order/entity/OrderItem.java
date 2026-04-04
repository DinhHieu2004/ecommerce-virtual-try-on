package com.xps.order.entity;

import java.math.BigDecimal;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Builder
@Table(name = "order_items")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String OrderItemId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    Order order;

    @Column(name = "product_id", nullable = false)
    String productId;

    String productName;

    String productImage;

    String shopId;
    String shopName;
    String skuCode;

    String variantInfo;

    BigDecimal unitPrice;
    Integer quantity;

    BigDecimal subtotal; // unitPrice * quantity
    BigDecimal discountAmount;
    BigDecimal finalPrice;
}
