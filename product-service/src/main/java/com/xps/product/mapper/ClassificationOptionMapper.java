package com.xps.product.mapper;


import com.xps.product.Entity.ClassificationOption;
import com.xps.product.dto.request.ClassificationOptionItemRequest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface ClassificationOptionMapper {


    @Mapping(target = "optionId", ignore = true)
    @Mapping(target = "classification", ignore = true)
    ClassificationOption toClassificationOption(ClassificationOptionItemRequest request);

    List<ClassificationOption> toClassificationOptionList(List<ClassificationOptionItemRequest> requests);
}