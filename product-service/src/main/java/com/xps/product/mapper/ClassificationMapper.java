package com.xps.product.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.product.dto.request.ProductClassificationRequest;
import com.xps.product.entity.ProductClassification;

@Mapper(componentModel = "spring")
public interface ClassificationMapper {

    @Mapping(target = "classificationId", ignore = true)
    @Mapping(target = "product", ignore = true)
    @Mapping(target = "options", ignore = true)
    ProductClassification toProductClassification(ProductClassificationRequest request);

    List<ProductClassification> toProductClassificationList(List<ProductClassificationRequest> requests);
}
