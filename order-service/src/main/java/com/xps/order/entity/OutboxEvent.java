package com.xps.order.entity;

import java.time.Instant;
import java.util.UUID;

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

    // ID ổn định của event; consumer dùng để chống xử lý message trùng.
    @Column(name = "event_id", nullable = false, unique = true, length = 36)
    String eventId;

    @Column(nullable = false, length = 150)
    String topic;

    @Column(name = "event_version", nullable = false)
    int eventVersion;

    /*
     * checkoutId hoặc sagaId để theo dõi toàn bộ workflow.
     */
    @Column(name = "correlation_id", length = 100)
    String correlationId;

    /*
     * Loại aggregate, ví dụ ORDER, RETURN_REQUEST.
     */
    @Column(name = "aggregate_type", nullable = false, length = 50)
    String aggregateType;
    /*
     * ID của aggregate, ví dụ orderId.
     * Giá trị này cũng được dùng làm Kafka message key.
     */
    @Column(name = "aggregate_id", nullable = false, length = 100)
    String aggregateId;
    /*
     * Loại event, ví dụ ORDER_CONFIRMED.
     */
    @Column(nullable = false, length = 100)
    String type;

    @Column(nullable = false, columnDefinition = "TEXT")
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
        if (eventId == null) {
            eventId = UUID.randomUUID().toString();
        }
        if (createdAt == null) {
            createdAt = now;
        }
        if (eventVersion == 0) {
            eventVersion = 1;
        }
        if (nextAttemptAt == null) {
            nextAttemptAt = now;
        }
    }
}
