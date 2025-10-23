package com.xps.product.mapper;

import org.mapstruct.Mapper;

import com.xps.product.Entity.Category;
import com.xps.product.dto.request.CategoryRequest;
import com.xps.product.dto.response.CategoryResponse;

@Mapper(componentModel = "spring")
public interface CategoryMapper {
    Category toCategory(CategoryRequest categoryRequest);

    CategoryResponse toCategoryResponse(Category category);
}
