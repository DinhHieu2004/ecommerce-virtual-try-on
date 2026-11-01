package com.xps.order.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.persistence.*;

import org.hibernate.annotations.Check;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Check(constraints = "total_amount >= 0 and total_price >= 0")
@Table(
        name = "orders",
        uniqueConstraints =
                @UniqueConstraint(
                        name = "uk_order_checkout_shop",
                        columnNames = {"user_id", "checkout_key", "shop_id"}),
        indexes = {
            @Index(name = "idx_orders_user_created", columnList = "user_id, created_at"),
            @Index(name = "idx_orders_status_created", columnList = "status, created_at")
        })
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String orderId;

    @Column(name = "user_id", nullable = false, updatable = false, length = 64)
    String userId;

    @Column(name = "checkout_key", length = 100)
    String checkoutKey;

    @Column(name = "shop_id", length = 64)
    String shopId;

    @Column(name = "recipient_email", length = 255)
    String recipientEmail;

    @Embedded
    ReceiverInfo receiverInfo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    OrderStatus status;

    String paymentId;

    @Column(columnDefinition = "TEXT")
    String paymentUrl;

    @Enumerated(EnumType.STRING)
    @Column(length = 24)
    PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    PaymentStatus paymentStatus;

    Instant paymentCompletedAt;
    String paymentTransactionId;

    @Column(name = "created_at", nullable = false, updatable = false)
    Instant createdAt;

    Instant completedAt;
    Instant refundedAt;

    @Column(name = "refund_completed")
    boolean refundCompleted;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL)
    List<OrderItem> items;

    @Column(name = "total_amount", nullable = false, precision = 19, scale = 2)
    BigDecimal totalAmount;

    @Column(name = "total_price", nullable = false, precision = 19, scale = 2)
    BigDecimal totalPrice;

    @Column(nullable = false)
    boolean sellerArchived;

    @Version
    long version;
}
