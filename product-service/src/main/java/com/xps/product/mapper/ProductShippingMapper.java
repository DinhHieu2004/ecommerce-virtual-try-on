package com.xps.product.mapper;

import org.mapstruct.Mapper;

import com.xps.product.dto.request.ProductShippingRequest;
import com.xps.product.dto.response.ProductShippingResponse;
import com.xps.product.entity.ProductShipping;

@Mapper(componentModel = "spring")
public interface ProductShippingMapper {

    ProductShipping toProductShipping(ProductShippingRequest request);

    ProductShippingResponse toProductShippingResponse(ProductShipping shipping);
}
