package com.xps.product.dto.response;

import com.xps.product.Entity.Image;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductResponse {
    String id;
    String name;
    String description;
    BigDecimal price;
    String SubCategoryId;
    List<ImageResponse> images;
    Instant createdAt;
    Instant updatedAt;
}
