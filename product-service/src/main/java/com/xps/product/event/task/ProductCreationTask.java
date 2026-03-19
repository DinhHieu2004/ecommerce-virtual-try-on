package com.xps.product.event.task;

import java.util.List;
import java.util.Map;

import com.xps.product.dto.request.ProductRequest;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductCreationTask {
    String productId;
    ProductRequest request;
    List<String> productImagesUrls;
    Map<String, String> variantImagesUrls;
}
