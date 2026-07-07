package com.xps.notification.dto.request;

import jakarta.validation.constraints.NotBlank;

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
public class HomeContentBlockRequest {
    @NotBlank(message = "INVALID_KEY")
    String blockKey;

    @NotBlank(message = "INVALID_KEY")
    String title;

    String subtitle;
    String body;
    String imageUrl;
    String targetUrl;
    Integer sortOrder;
}
