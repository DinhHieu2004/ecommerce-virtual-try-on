package com.xps.product.event.task;

import com.xps.product.Entity.Product;
import com.xps.product.dto.request.ProductShippingRequest;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@FieldDefaults(level = AccessLevel.PRIVATE)
@AllArgsConstructor
@NoArgsConstructor
@Getter
public class ShippingTask {
    String productId;
    ProductShippingRequest shipping;
}
