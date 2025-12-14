package com.xps.product.service;

import com.xps.product.Entity.Product;
import com.xps.product.Entity.ProductVariant;
import com.xps.product.Entity.VariantOption;
import com.xps.product.dto.request.ProductVariantRequest;
import com.xps.product.dto.response.ProductVariantResponse;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.mapper.ProductVariantMapper;
import com.xps.product.mapper.VariantOptionMapper;
import com.xps.product.repository.ProductRepository;
import com.xps.product.repository.ProductVariantRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductVariantService {

    ProductVariantRepository variantRepository;
    ProductVariantMapper variantMapper;
    VariantOptionMapper optionMapper;
    ProductRepository productRepository;


    @Transactional
    public List<ProductVariantResponse> createVariants(String productId
            , List<ProductVariantRequest> variants
            , Map<String, String> variantImageUrls
    ) {
        log.info("Variant image urls: {}", variantImageUrls);

        List<String> requestSkus = variants.stream()
                .map(ProductVariantRequest::getSku)
                .collect(Collectors.toList());

        List<ProductVariant> existingVariants = variantRepository.findBySkuIn(requestSkus);

        if (!existingVariants.isEmpty()) {
            String duplicateSkus = existingVariants.stream()
                    .map(ProductVariant::getSku)
                    .collect(Collectors.joining(", "));
            log.error("Create variants failed: Duplicate SKU(s) found: {}", duplicateSkus);
            throw new AppException(ErrorCode.SKU_ALREADY_EXISTS);
        }

        List<ProductVariant> variantEntities = variants.stream()
                .map(request -> {
                    Product productRef = productRepository.getReferenceById(productId);
                    ProductVariant variant = variantMapper.toProductVariant(request);
                    variant.setProduct(productRef);

                    String imageUrl = variantImageUrls.get(variant.getSku());
                    if (imageUrl != null) {
                        variant.setVariantImage(imageUrl);
                    }

                    List<VariantOption> optionEntities = optionMapper.toVariantOptionList(request.getOptions());
                    optionEntities.forEach(option -> option.setVariant(variant));
                    variant.setVariantOptions(optionEntities);

                    return variant;
                })
                .collect(Collectors.toList());

        List<ProductVariant> savedVariants = variantRepository.saveAll(variantEntities);


        return savedVariants.stream()
                .map(variantMapper::toProductVariantResponse)
                .collect(Collectors.toList());

    }

}