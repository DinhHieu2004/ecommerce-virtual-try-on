package com.xps.product.service;

import java.util.List;

import com.xps.product.repository.ProductRepository;
import org.springframework.stereotype.Service;

import com.xps.product.Entity.Product;
import com.xps.product.Entity.ProductAttribute;
import com.xps.product.dto.request.ProductAttributeRequest;
import com.xps.product.dto.response.ProductAttributeResponse;
import com.xps.product.mapper.ProductAttributeMapper;
import com.xps.product.repository.ProductAttributeRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Service
public class ProductAttributeService {
    ProductAttributeRepository productAttributeRepository;
    ProductAttributeMapper productAttributeMapper;
    ProductRepository productRepository;

    public List<ProductAttributeResponse> createAttributes(String productId, List<ProductAttributeRequest> attributes) {
        Product productRef = productRepository.getReferenceById(productId);
        List<ProductAttribute> attributeEntities = attributes.stream()
                .map(productAttributeMapper::toProductAttribute)
                .peek(attr -> attr.setProduct(productRef))
                .toList();

        return productAttributeRepository.saveAll(attributeEntities).stream()
                .map(productAttributeMapper::toProductAttributeResponse)
                .toList();
    }
}
