package com.xps.product.service;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.event.dto.OrderEvent;
import com.xps.product.dto.request.OptionIdsRequest;
import com.xps.product.dto.request.ProductVariantRequest;
import com.xps.product.dto.request.VariantOptionRequest;
import com.xps.product.dto.response.ProductVariantResponse;
import com.xps.product.dto.response.VariantForCartAndOrderResponse;
import com.xps.product.entity.Product;
import com.xps.product.entity.ProductVariant;
import com.xps.product.entity.VariantOption;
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

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductVariantService {

    ProductVariantRepository variantRepository;
    ProductVariantMapper variantMapper;
    VariantOptionMapper optionMapper;
    ProductRepository productRepository;

    public VariantForCartAndOrderResponse getInfoVariant(OptionIdsRequest request) {
        if (request == null || request.getOptionIds() == null || request.getOptionIds().length == 0) {
            throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
        }
        Set<String> requestedOptionIds =
                Arrays.stream(request.getOptionIds()).filter(Objects::nonNull).collect(Collectors.toSet());

        ProductVariant variant = variantRepository
                .findByExactOptionIds(requestedOptionIds, (long) requestedOptionIds.size())
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));

        return VariantForCartAndOrderResponse.builder()
                .variantId(variant.getVariantId())
                .price(variant.getPrice())
                .stockQuantity(variant.getStockQuantity())
                .sku(variant.getSku())
                .variantImage(variant.getVariantImage())
                .build();
    }

    @Transactional
    public List<ProductVariantResponse> createVariants(
            String productId, List<ProductVariantRequest> variants, Map<String, String> variantImageUrls) {
        log.info("Variant image urls: {}", variantImageUrls);

        List<String> requestSkus =
                variants.stream().map(ProductVariantRequest::getSku).collect(Collectors.toList());

        List<ProductVariant> existingVariants = variantRepository.findBySkuIn(requestSkus);

        if (!existingVariants.isEmpty()) {
            String duplicateSkus =
                    existingVariants.stream().map(ProductVariant::getSku).collect(Collectors.joining(", "));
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

                    // ensure each VariantOptionRequest has productId set so ClassificationService can resolve option by
                    // product
                    List<VariantOptionRequest> optionRequests = request.getOptions();
                    List<VariantOptionRequest> enrichedOptions = optionRequests == null
                            ? null
                            : optionRequests.stream()
                                    .map(o -> VariantOptionRequest.builder()
                                            .productId(productId)
                                            .classificationName(o.getClassificationName())
                                            .optionName(o.getOptionName())
                                            .build())
                                    .collect(Collectors.toList());

                    List<VariantOption> optionEntities = optionMapper.toVariantOptionList(enrichedOptions);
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

    @Transactional
    public boolean decreaseStockForOrder(List<OrderEvent.Item> items) {
        for (OrderEvent.Item item : items) {
            // 1. Tìm variant và Lock nó lại để không ai sửa được lúc này
            ProductVariant variant = variantRepository
                    .findByIdWithLock(item.variantId())
                    .orElseThrow(() -> new RuntimeException("Variant not found: " + item.variantId()));

            // 2. Kiểm tra tồn kho
            if (variant.getStockQuantity() < item.quantity()) {
                // Nếu một món hết hàng, ném lỗi để @Transactional rollback toàn bộ
                log.warn("Out of stock for variant: {}", item.variantId());
                return false;
            }

            // 3. Trừ kho
            variant.setStockQuantity(variant.getStockQuantity() - item.quantity());
            variantRepository.save(variant);
        }
        return true;
    }
}
