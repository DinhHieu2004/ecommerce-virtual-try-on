package com.xps.product.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.xps.product.dto.request.ClassificationOptionItemRequest;
import com.xps.product.entity.ClassificationOption;

@Mapper(componentModel = "spring")
public interface ClassificationOptionMapper {

    @Mapping(target = "optionId", ignore = true)
    @Mapping(target = "classification", ignore = true)
    ClassificationOption toClassificationOption(ClassificationOptionItemRequest request);

    List<ClassificationOption> toClassificationOptionList(List<ClassificationOptionItemRequest> requests);
}
