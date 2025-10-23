package com.xps.product.mapper;

import com.xps.product.Entity.SubCategory;
import com.xps.product.dto.request.SubCategoryCreateRequest;
import com.xps.product.dto.response.SubCategoryResponse;
import org.mapstruct.Mapper;

@Mapper(componentModel= "spring")
public interface SubCategoryMapper {

    SubCategoryResponse toSubCategoryResponse(SubCategory subCategory);
    SubCategory toSubCategory(SubCategoryCreateRequest subCategoryCreateRequest);
}
