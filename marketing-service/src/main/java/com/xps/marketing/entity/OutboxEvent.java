package com.xps.marketing.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Entity
@Table(
        name = "outbox_events",
        indexes = @Index(name = "idx_marketing_outbox_due", columnList = "sent,dead,next_attempt_at,created_at"))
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

    @Column(name = "created_at")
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
