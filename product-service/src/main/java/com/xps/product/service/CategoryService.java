package com.xps.product.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.xps.product.Entity.Category;
import com.xps.product.dto.request.CategoryRequest;
import com.xps.product.dto.response.CategoryResponse;
import com.xps.product.mapper.CategoryMapper;
import com.xps.product.repository.CategoryRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class CategoryService {

    CategoryRepository categoryRepository;
    CategoryMapper categoryMapper;

    public CategoryResponse create(CategoryRequest categoryRequest) {

        Category category = categoryMapper.toCategory(categoryRequest);

        return categoryMapper.toCategoryResponse(categoryRepository.save(category));
    }

    public List<CategoryResponse> getAll() {

        List<Category> categoryList = categoryRepository.findAll();

        return categoryList.stream().map(categoryMapper::toCategoryResponse).toList();
    }
}
