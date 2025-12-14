package com.xps.product.service;

import com.xps.product.Entity.Product;
import com.xps.product.Entity.ProductProgress;
import com.xps.product.Entity.ProductStatus;
import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.ProductRequest;
import com.xps.product.dto.response.FileResponse;
import com.xps.product.event.EventPublisher;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.mapper.ProductMapper;
import com.xps.product.repository.ProductProgressRepository;
import com.xps.product.repository.ProductRepository;
import com.xps.product.repository.httpClient.FileClient;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductService {

    ProductRepository productRepository;
    ProductProgressRepository progressRepository;
    ProductMapper productMapper;
    FileClient fileClient;
    EventPublisher eventPublisher;
    ProductProgressService progressService;


    @Transactional
    public Product createProduct(
            ProductRequest productRequest,
            MultipartFile[] productImages,
            Map<String, MultipartFile> variantImages
    ) {


        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String userId = authentication.getName();

        Product product = productMapper.toProduct(productRequest);
        product.setStatus(ProductStatus.creating);
        product.setUserId(userId);
        product = productRepository.save(product);

        ProductProgress productProgress = ProductProgress.builder()
                .productId(product.getProductId())
                .build();
        progressRepository.save(productProgress);

        progressService.initProgress(product.getProductId());

        List<String> uploadedProductImages = uploadProductImages(productImages);

        Map<String, String> uploadedVariantImages = uploadVariantImages(variantImages);

        eventPublisher.publishCreationTask(
                productRequest,
                product.getProductId(),
                uploadedProductImages,
                uploadedVariantImages
        );

        return product;
    }

    private List<String> uploadProductImages(MultipartFile[] files) {
        if (files == null || files.length == 0) return List.of();

        try {
            ApiResponse<List<FileResponse>> response = fileClient.uploadMedias(files);
            List<FileResponse> result = response.getResult();
            if (result == null || result.isEmpty()) return List.of();

            return result.stream().map(FileResponse::getUrl).toList();
        } catch (Exception e) {
           // log.error("Upload product images failed during creation. Rollbacking DB transaction.", e);
            throw new AppException(ErrorCode.LOAD_IMAGE_FAILED);
        }
    }


    private Map<String, String> uploadVariantImages(Map<String, MultipartFile> variantImages) {
        if (variantImages == null || variantImages.isEmpty()) return Collections.emptyMap();

        try {
            MultipartFile[] files = variantImages.values().toArray(new MultipartFile[0]);
            ApiResponse<List<FileResponse>> response = fileClient.uploadMedias(files);
            List<FileResponse> result = response.getResult();

            if (result == null || result.isEmpty() || result.size() != files.length) {
                log.warn("File service returned incomplete result for variant images.");
                return Collections.emptyMap();
            }

            String[] skus = variantImages.keySet().toArray(new String[0]);
            return IntStream.range(0, result.size())
                    .boxed()
                    .collect(Collectors.toMap(i -> skus[i], i -> result.get(i).getUrl()));

        } catch (Exception e) {
            log.error("Upload variant images failed during creation. Rollbacking DB transaction.", e);
            throw new AppException(ErrorCode.UPLOAD_IMAGE_FAILED);
        }
    }
}