package com.xps.product.kafka.task;

import java.util.List;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ImageTask {
    String productId;
    List<String> images;
}
