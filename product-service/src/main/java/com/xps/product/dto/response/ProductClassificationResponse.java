package com.xps.product.dto.response;

import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductClassificationResponse {
    String classificationId;
    String classificationName;
    ClassificationLevelResponse classificationLevel;
    List<ClassificationOptionResponse> options;
}
