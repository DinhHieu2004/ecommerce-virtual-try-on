package com.xps.product.dto.response;

import java.time.Instant;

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
public class ReviewResponse {
    String id;
    String orderItemId;
    String productId;
    String shopId;
    String userId;
    String commenterName;
    Integer rating;
    String comment;
    boolean hidden;
    Instant createdAt;
    Instant updatedAt;
}
