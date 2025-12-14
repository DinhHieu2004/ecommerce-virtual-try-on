package com.xps.product.dto.request;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ClassificationOptionItemRequest {
    String optionName;
    String optionImage;
    Integer displayOrder;
}
