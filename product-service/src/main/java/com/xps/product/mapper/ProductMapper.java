package com.xps.product.mapper;

import com.xps.product.Entity.Product;
import com.xps.product.dto.request.ProductCreateRequest;
import com.xps.product.dto.response.ProductResponse;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ProductMapper {

    Product toProduct(ProductCreateRequest product);
    ProductResponse toProductResponse(Product product);
}
