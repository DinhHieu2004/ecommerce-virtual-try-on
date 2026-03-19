package com.xps.product.service;

import java.util.List;
import java.util.stream.IntStream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.product.dto.response.ProductImageResponse;
import com.xps.product.entity.ImageType;
import com.xps.product.entity.Product;
import com.xps.product.entity.ProductImage;
import com.xps.product.mapper.ProductImageMapper;
import com.xps.product.repository.ProductImageRepository;
import com.xps.product.repository.ProductRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class ProductImageService {

    ProductImageMapper productImageMapper;
    ProductRepository productRepository;
    ProductImageRepository productImageRepository;

    @Transactional
    public List<ProductImageResponse> createProductImages(String productId, List<String> productImageUrls) {

        List<ProductImage> productImageList = mapUrlsToImageEntities(productImageUrls);

        Product productRef = productRepository.getReferenceById(productId);
        productImageList.forEach(img -> img.setProduct(productRef));

        List<ProductImage> savedImages = productImageRepository.saveAll(productImageList);

        return savedImages.stream()
                .map(productImageMapper::toProductImageResponse)
                .toList();
    }

    private List<ProductImage> mapUrlsToImageEntities(List<String> productImageUrls) {
        return IntStream.range(0, productImageUrls.size())
                .mapToObj(i -> {
                    String url = productImageUrls.get(i);

                    return ProductImage.builder()
                            .imageUrl(url)
                            .imageType(ImageType.gallery)
                            .displayOrder(i + 1)
                            .build();
                })
                .toList();
    }
}
