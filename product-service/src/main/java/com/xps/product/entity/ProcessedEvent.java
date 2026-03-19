package com.xps.product.entity;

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
@Table(name = "processed_event", uniqueConstraints = @UniqueConstraint(columnNames = {"orderId", "variantId"}))
public class ProcessedEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    String orderId;
    String variantId;
}
