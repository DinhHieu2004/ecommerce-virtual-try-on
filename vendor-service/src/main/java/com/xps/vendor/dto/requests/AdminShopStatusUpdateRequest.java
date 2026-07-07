package com.xps.vendor.dto.requests;

import com.xps.vendor.entity.ShopStatus;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AdminShopStatusUpdateRequest {
    ShopStatus status;
}
