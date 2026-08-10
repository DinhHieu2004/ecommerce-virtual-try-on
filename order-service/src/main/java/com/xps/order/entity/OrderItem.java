package com.xps.order.entity;

import java.math.BigDecimal;

import jakarta.persistence.*;

import org.hibernate.annotations.Check;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Check(constraints = "quantity > 0 and unit_price >= 0 and subtotal >= 0 and discount_amount >= 0 and final_price >= 0")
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

    @Column(nullable = false)
    String productName;

    String productImage;

    @Column(nullable = false, length = 64)
    String shopId;

    String shopName;
    String skuCode;

    @Column(nullable = false, length = 64)
    String variantInfo;

    @Column(name = "unit_price", nullable = false, precision = 19, scale = 2)
    BigDecimal unitPrice;

    @Column(nullable = false)
    Integer quantity;

    @Column(nullable = false, precision = 19, scale = 2)
    BigDecimal subtotal; // unitPrice * quantity

    @Column(name = "discount_amount", nullable = false, precision = 19, scale = 2)
    BigDecimal discountAmount;

    @Column(name = "final_price", nullable = false, precision = 19, scale = 2)
    BigDecimal finalPrice;
}
