package com.xps.notification.dto.response;

import java.time.Instant;

import com.xps.notification.entity.NotificationMessageStatus;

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
public class HomeContentBlockResponse {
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
