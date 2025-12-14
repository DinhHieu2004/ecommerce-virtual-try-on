package com.xps.product.dto.request;

import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductClassificationRequest {
    String classificationName;
    ClassificationLevelRequest classificationLevel;
    List<ClassificationOptionItemRequest> options;
}
