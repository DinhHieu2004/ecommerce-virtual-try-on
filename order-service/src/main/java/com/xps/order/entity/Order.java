package com.xps.order.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "orders")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String orderId;

    String userId;

    @Embedded
    ReceiverInfo receiverInfo;

    @Enumerated(EnumType.STRING)
    OrderStatus status;

    String paymentId;
    String paymentUrl;

    @Enumerated(EnumType.STRING)
    PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    PaymentStatus paymentStatus;

    Instant paymentCompletedAt;
    String paymentTransactionId;

    Instant createdAt;
    Instant completedAt;
    Instant refundedAt;

    @Column(name = "refund_completed")
    boolean refundCompleted;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL)
    List<OrderItem> items;

    BigDecimal totalAmount;
    BigDecimal totalPrice;
}
