package com.xps.product.service.cache;

import java.util.ArrayList;
import java.util.List;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import com.xps.product.dto.response.CategoryResponse;
import com.xps.product.mapper.CategoryMapper;
import com.xps.product.repository.CategoryRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CategoryCache {

    private final CategoryRepository categoryRepository;
    private final CategoryMapper categoryMapper;

    @Cacheable(cacheNames = "productCategories", key = "'all'", unless = "#result ==null")
    public List<CategoryResponse> getAll() {
        return new ArrayList<>(categoryRepository.findAll().stream()
                .map(categoryMapper::toCategoryResponse)
                .toList());
    }
}
