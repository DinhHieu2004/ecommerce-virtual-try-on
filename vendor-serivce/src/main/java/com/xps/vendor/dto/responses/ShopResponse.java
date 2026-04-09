package com.xps.vendor.dto.responses;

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
    ShopStatus status;
    LocalDateTime createdAt;
    LocalDateTime updatedAt;
}
