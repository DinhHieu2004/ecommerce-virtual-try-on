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
@Document(collection = "home_content_blocks")
public class HomeContentBlock {
    @Id
    String id;

    String blockKey;
    String title;
    String subtitle;
    String body;
    String imageUrl;
    String targetUrl;
    Integer sortOrder;
    NotificationMessageStatus status;
    Instant createdAt;
    Instant updatedAt;
}
