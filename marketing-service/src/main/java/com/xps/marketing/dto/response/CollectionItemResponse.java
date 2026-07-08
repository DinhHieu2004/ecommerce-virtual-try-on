package com.xps.marketing.dto.response;

import java.time.Instant;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CollectionItemResponse {
    String itemId;
    String productId;
    String shopId;
    Integer sortOrder;
    Instant createdAt;
}
