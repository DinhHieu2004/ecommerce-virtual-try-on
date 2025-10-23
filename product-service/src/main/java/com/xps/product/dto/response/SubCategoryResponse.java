package com.xps.product.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SubCategoryResponse {
    String id;
    String name;
    String description;
    String categoryId;
    String imageUrl;
}
