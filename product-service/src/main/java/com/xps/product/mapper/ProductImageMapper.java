package com.xps.product.mapper;

import org.mapstruct.Mapper;

import com.xps.product.dto.request.ProductImageRequest;
import com.xps.product.dto.response.ProductImageResponse;
import com.xps.product.entity.ProductImage;

@Mapper(componentModel = "spring")
public interface ProductImageMapper {

    ProductImage toProductImage(ProductImageRequest request);

    ProductImageResponse toProductImageResponse(ProductImage productImage);
}
