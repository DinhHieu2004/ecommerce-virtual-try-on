package com.xps.order.dto.vendor;

import java.time.LocalDateTime;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ShopResponse {
    String shopId;
    String ownerId;
    String name;
    String description;
    String status;
    LocalDateTime createdAt;
    LocalDateTime updatedAt;
}
