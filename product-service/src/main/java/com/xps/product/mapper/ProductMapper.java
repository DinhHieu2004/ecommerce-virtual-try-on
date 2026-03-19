package com.xps.product.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.product.dto.request.ProductRequest;
import com.xps.product.dto.response.ProductResponse;
import com.xps.product.entity.Product;

@Mapper(componentModel = "spring")
public interface ProductMapper {

    @Mapping(source = "categoryId", target = "category.categoryId")
    @Mapping(source = "brandId", target = "brand.brandId")
    Product toProduct(ProductRequest request);

    ProductResponse toProductResponse(Product product);
}
