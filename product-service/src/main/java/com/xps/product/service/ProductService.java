package com.xps.product.service;

import com.xps.product.Entity.Image;
import com.xps.product.Entity.Product;
import com.xps.product.dto.request.ProductCreateRequest;
import com.xps.product.dto.response.PageResponse;
import com.xps.product.dto.response.ProductResponse;
import com.xps.product.mapper.ImageMapper;
import com.xps.product.mapper.ProductMapper;
import com.xps.product.repository.ProductRepository;
import com.xps.product.repository.httpClient.FileClient;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.attribute.FileAttribute;
import java.time.Instant;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductService {
    ProductRepository productRepository;
    ProductMapper productMapper;
    ImageMapper imageMapper;
    FileClient fileClient;

    public ProductResponse createProduct(ProductCreateRequest productCreateRequest, MultipartFile[] files) {

        //create product from productRequest
        Product product = productMapper.toProduct(productCreateRequest);
        Instant now = Instant.now();
        product.setCreatedAt(now);
        product.setUpdatedAt(now);

        //call file service to upload files
        List<Image> images = fileClient.uploadMedias(files)
                .getResult()
                .stream()
                .map(fr -> new Image(fr.getUrl(),null))
                .toList();
        product.setImages(images);

        ProductResponse response = productMapper.toProductResponse(productRepository.save(product));
        response.setImages(images.stream().map(imageMapper::imageToImageResponse).toList());
        return response;
    }

    public PageResponse<ProductResponse> getProducts(int page, int size) {

        Sort sort = Sort.by("createdAt").descending();

        Pageable pageable = PageRequest.of(page -1, size, sort);

        var pageData  = productRepository.findAll(pageable);

        var productList = pageData.getContent().stream().map(productMapper::toProductResponse).toList();

        return PageResponse.<ProductResponse>builder()
                .currentPage(page)
                .pageSize(pageData.getSize())
                .totalPages(pageData.getTotalPages())
                .totalElements(pageData.getTotalElements())
                .data(productList)
                .build();
    }
}
