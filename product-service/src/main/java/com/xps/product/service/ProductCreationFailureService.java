package com.xps.product.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.product.entity.ProductStatus;
import com.xps.product.repository.ProductRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductCreationFailureService {

    ProductRepository productRepository;

    @Transactional
    public void markFailed(String productId) {
        productRepository.findById(productId).ifPresent(product -> {
            if (product.getStatus() == ProductStatus.creating) {
                product.setStatus(ProductStatus.failed);
            }
        });
    }
}
