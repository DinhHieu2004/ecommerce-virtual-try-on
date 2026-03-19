package com.xps.product.mapper;

import org.mapstruct.Mapper;

import com.xps.product.dto.request.BrandRequest;
import com.xps.product.dto.response.BrandResponse;
import com.xps.product.entity.Brand;

@Mapper(componentModel = "spring")
public interface BrandMapper {

    BrandResponse toBrandResponse(Brand brand);

    Brand toBrand(BrandRequest request);
}
