package com.xps.product.mapper;

import com.xps.product.Entity.ProductClassification;
import com.xps.product.dto.request.ProductClassificationRequest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface ClassificationMapper {


    @Mapping(target = "classificationId", ignore = true)
    @Mapping(target = "product", ignore = true)
    @Mapping(target = "options", ignore = true)
    ProductClassification toProductClassification(ProductClassificationRequest request);

    List<ProductClassification> toProductClassificationList(List<ProductClassificationRequest> requests);
}