package com.xps.product.mapper;

import org.mapstruct.Mapper;

import com.xps.product.dto.request.ProductAttributeRequest;
import com.xps.product.dto.response.ProductAttributeResponse;
import com.xps.product.entity.ProductAttribute;

@Mapper(componentModel = "spring")
public interface ProductAttributeMapper {

    ProductAttribute toProductAttribute(ProductAttributeRequest request);

    ProductAttributeResponse toProductAttributeResponse(ProductAttribute productAttribute);
}
