package com.xps.order.entity;

import java.time.Instant;

import jakarta.persistence.*;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Table(
        name = "outbox_events",
        indexes = @Index(name = "idx_order_outbox_due", columnList = "sent,dead,next_attempt_at,created_at"))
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

    boolean dead;

    int attempts;

    @Column(name = "next_attempt_at")
    Instant nextAttemptAt;

    Instant lockedAt;
    Instant sentAt;

    @Column(length = 2000)
    String lastError;

    Instant createdAt;

    @Version
    long version;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (nextAttemptAt == null) nextAttemptAt = now;
    }
}
