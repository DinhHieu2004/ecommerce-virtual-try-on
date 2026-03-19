package com.xps.order.entity;

import java.time.Instant;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "outbox_events")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OutboxEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    String aggregateType;

    String aggregateId;

    String type;

    @Column(columnDefinition = "TEXT")
    String payload;

    boolean sent;

    Instant createdAt;
}
