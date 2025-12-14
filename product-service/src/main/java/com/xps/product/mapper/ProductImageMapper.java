package com.xps.product.mapper;

import com.xps.product.Entity.ProductImage;
import com.xps.product.dto.request.ProductImageRequest;
import com.xps.product.dto.response.ProductImageResponse;
import com.xps.product.dto.response.ProductResponse;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ProductImageMapper {

    ProductImage toProductImage(ProductImageRequest request);


    ProductImageResponse toProductImageResponse(ProductImage productImage);
}
