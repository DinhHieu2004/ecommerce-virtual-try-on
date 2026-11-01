package com.xps.notification.entity;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Document(collection = "notification_deliveries")
@CompoundIndex(name = "uk_notification_event_channel", def = "{'eventId': 1, 'channel': 1}", unique = true)
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationDelivery {
    @Id
    String id;

    String eventId;
    String eventType;
    String aggregateId;
    String channel;
    String recipient;
    String subject;
    String body;
    NotificationDeliveryStatus status;
    int attempts;
    Instant nextAttemptAt;
    Instant lockedAt;
    Instant sentAt;
    String lastError;
    Instant createdAt;
    Instant updatedAt;
}
