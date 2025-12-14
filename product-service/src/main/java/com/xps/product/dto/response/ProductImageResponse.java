package com.xps.product.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductImageResponse {
    String imageId;
    String imageUrl;
    ImageType imageType;
    Integer displayOrder;
    String aspectRatio;
}
