package com.xps.product.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.product.dto.request.VariantOptionRequest;
import com.xps.product.entity.VariantOption;
import com.xps.product.service.ClassificationService;

@Mapper(
        componentModel = "spring",
        uses = {ClassificationService.class})
public interface VariantOptionMapper {

    @Mapping(target = "variantOptionId", ignore = true)
    @Mapping(target = "variant", ignore = true)
    @Mapping(target = "option", source = "request", qualifiedByName = "mapOption")
    VariantOption toVariantOption(VariantOptionRequest request);

    List<VariantOption> toVariantOptionList(List<VariantOptionRequest> requests);
}
