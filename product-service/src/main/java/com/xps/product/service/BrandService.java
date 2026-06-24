package com.xps.product.service;

import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;

import com.xps.product.dto.response.BrandResponse;
import com.xps.product.repository.BrandRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class BrandService {

    BrandRepository brandRepository;

    public List<BrandResponse> getAllBrands() {
        return brandRepository.findAll().stream()
                .sorted(Comparator.comparing(
                        brand -> brand.getBrandName() == null ? "" : brand.getBrandName(),
                        String.CASE_INSENSITIVE_ORDER))
                .map(brand -> BrandResponse.builder()
                        .brandId(brand.getBrandId())
                        .brandName(brand.getBrandName())
                        .build())
                .toList();
    }
}
