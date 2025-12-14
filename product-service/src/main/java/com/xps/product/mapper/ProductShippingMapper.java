package com.xps.product.mapper;

import com.xps.product.Entity.ProductShipping;
import com.xps.product.dto.request.ProductShippingRequest;
import com.xps.product.dto.response.ProductShippingResponse;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ProductShippingMapper {

    ProductShipping toProductShipping(ProductShippingRequest request);

    ProductShippingResponse toProductShippingResponse(ProductShipping shipping);
}
