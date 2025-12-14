package com.xps.product.dto.request;

import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductImageRequest {

    String imageUrl;

    @Enumerated(EnumType.STRING)
    ImageTypeRequest imageType;

    Integer displayOrder;
    String aspectRatio;
}
