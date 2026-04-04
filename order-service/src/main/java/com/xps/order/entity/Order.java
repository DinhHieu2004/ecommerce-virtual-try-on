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

    Instant createdAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL)
    List<OrderItem> items;

    BigDecimal totalAmount;
    BigDecimal totalPrice;
}
