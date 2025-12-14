package com.xps.product.mapper;

import com.xps.product.Entity.ProductAttribute;
import com.xps.product.dto.request.ProductAttributeRequest;
import com.xps.product.dto.response.ProductAttributeResponse;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ProductAttributeMapper {

    ProductAttribute toProductAttribute(ProductAttributeRequest request);

    ProductAttributeResponse toProductAttributeResponse(ProductAttribute productAttribute);
}
