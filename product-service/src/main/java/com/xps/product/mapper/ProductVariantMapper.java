package com.xps.product.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.product.dto.request.ProductVariantRequest;
import com.xps.product.dto.response.ProductVariantResponse;
import com.xps.product.entity.ProductVariant;

@Mapper(componentModel = "spring")
public interface ProductVariantMapper {
    @Mapping(target = "variantId", ignore = true)
    @Mapping(target = "product", ignore = true)
    @Mapping(target = "isActive", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    ProductVariant toProductVariant(ProductVariantRequest request);

    ProductVariantResponse toProductVariantResponse(ProductVariant variant);
}
