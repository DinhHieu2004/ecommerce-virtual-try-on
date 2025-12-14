package com.xps.product.event.task;

import java.util.List;

import com.xps.product.Entity.Product;
import com.xps.product.dto.request.ProductAttributeRequest;

import lombok.*;
import lombok.experimental.FieldDefaults;

@FieldDefaults(level = AccessLevel.PRIVATE)
@AllArgsConstructor
@NoArgsConstructor
@Getter
public class AttributeTask {
    String productId;
    List<ProductAttributeRequest> attributes;
}
