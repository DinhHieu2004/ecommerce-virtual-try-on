package com.xps.product.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.product.dto.request.ProductRequest;
import com.xps.product.dto.response.ProductResponse;
import com.xps.product.entity.Product;

@Mapper(
        componentModel = "spring",
        uses = {BrandMapper.class, CategoryMapper.class})
public interface ProductMapper {

    @Mapping(source = "categoryId", target = "category.categoryId")
    @Mapping(source = "brandId", target = "brand.brandId")
    Product toProduct(ProductRequest request);

    @Mapping(source = "category", target = "category")
    @Mapping(source = "brand", target = "brand")
    ProductResponse toProductResponse(Product product);
}
