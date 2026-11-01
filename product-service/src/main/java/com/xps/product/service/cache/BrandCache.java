package com.xps.product.service.cache;

import java.util.ArrayList;
import java.util.List;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import com.xps.product.dto.response.BrandResponse;
import com.xps.product.mapper.BrandMapper;
import com.xps.product.repository.BrandRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BrandCache {

    private final BrandRepository brandRepository;
    private final BrandMapper brandMapper;

    @Cacheable(cacheNames = "productBrands", key = "'all'", unless = "#result ==null")
    public List<BrandResponse> getAll() {
        return new ArrayList<>(brandRepository.findAll().stream()
                .map(brandMapper::toBrandResponse)
                .toList());
    }
}
