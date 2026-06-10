package com.xps.search.dto.vendor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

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
@JsonIgnoreProperties(ignoreUnknown = true)
public class ShopResponse {
    String shopId;
    String ownerId;
    String name;
    String description;
    String avatar;
    String location;
    Integer ratingCount;
    BigDecimal ratingAverage;
    String status;
    LocalDateTime createdAt;
    LocalDateTime updatedAt;
}
