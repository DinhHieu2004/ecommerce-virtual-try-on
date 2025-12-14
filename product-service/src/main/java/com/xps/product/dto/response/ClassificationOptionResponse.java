package com.xps.product.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ClassificationOptionResponse {
    String optionId;
    String optionName;
    String optionImage;
    Integer displayOrder;
}
