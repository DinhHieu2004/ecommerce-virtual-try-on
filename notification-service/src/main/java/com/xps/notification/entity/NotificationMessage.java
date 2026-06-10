package com.xps.notification.entity;

import java.time.Instant;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Document(collection = "notification_messages")
public class NotificationMessage {
    @Id
    String id;

    String title;
    String body;
    String targetUrl;
    NotificationMessageStatus status;
    Instant createdAt;
    Instant updatedAt;
}
