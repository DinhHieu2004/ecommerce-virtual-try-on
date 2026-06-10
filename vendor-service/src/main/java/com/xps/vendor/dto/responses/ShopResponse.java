package com.xps.vendor.dto.responses;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.xps.vendor.entity.ShopStatus;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Builder
@Getter
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ShopResponse {

    String shopId;
    String ownerId;
    String name;
    String description;
    String avatar;
    String location;
    Integer ratingCount;
    BigDecimal ratingAverage;
    ShopStatus status;
    LocalDateTime createdAt;
    LocalDateTime updatedAt;
}
