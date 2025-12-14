package com.xps.product.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
class ClassificationOptionRequest {
    @NotBlank(message = "Option name is required")
    String optionName;

    String optionImage;

    @Min(value = 0, message = "Display order must be positive")
    Integer displayOrder;
}
