package com.xps.product.service;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.product.dto.request.OptionIdsRequest;
import com.xps.product.dto.request.ProductVariantRequest;
import com.xps.product.dto.request.PromotionPricingRequest;
import com.xps.product.dto.request.VariantOptionRequest;
import com.xps.product.dto.response.ProductVariantResponse;
import com.xps.product.dto.response.PromotionPricingResponse;
import com.xps.product.dto.response.VariantForCartAndOrderResponse;
import com.xps.product.entity.Product;
import com.xps.product.entity.ProductVariant;
import com.xps.product.entity.VariantOption;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.kafka.dto.OrderEvent;
import com.xps.product.kafka.dto.ProductPriceEvent;
import com.xps.product.kafka.producer.ProductPriceProducer;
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
    ProductPriceProducer productPriceProducer;
    PromotionPricingFacade promotionPricingFacade;

    public VariantForCartAndOrderResponse getInfoVariant(OptionIdsRequest request) {
        if (request == null || request.getOptionIds() == null || request.getOptionIds().length == 0) {
            throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
        }
        Set<String> requestedOptionIds =
                Arrays.stream(request.getOptionIds()).filter(Objects::nonNull).collect(Collectors.toSet());

        ProductVariant variant = variantRepository
                .findByExactOptionIds(requestedOptionIds, (long) requestedOptionIds.size())
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));

        PromotionPricingResponse.ItemPricing pricing = promotionPricingFacade
                .quoteByVariantId(List.of(PromotionPricingRequest.Item.builder()
                        .productId(variant.getProduct().getProductId())
                        .variantId(variant.getVariantId())
                        .unitPrice(variant.getPrice())
                        .quantity(1)
                        .build()))
                .get(variant.getVariantId());

        VariantForCartAndOrderResponse response = VariantForCartAndOrderResponse.builder()
                .variantId(variant.getVariantId())
                .price(variant.getPrice())
                .originalPrice(variant.getPrice())
                .stockQuantity(variant.getStockQuantity())
                .sku(variant.getSku())
                .variantImage(variant.getVariantImage())
                .onPromotion(false)
                .build();

        if (pricing != null && pricing.getFinalUnitPrice() != null && pricing.getPromotionId() != null) {
            response.setPrice(pricing.getFinalUnitPrice());
            response.setPromotionId(pricing.getPromotionId());
            response.setPromotionItemId(pricing.getPromotionItemId());
            response.setPromotionType(pricing.getPromotionType());
            response.setDiscountType(pricing.getDiscountType());
            response.setDiscountValue(pricing.getDiscountValue());
            response.setPromotionStartTime(pricing.getStartTime());
            response.setPromotionEndTime(pricing.getEndTime());
            response.setPromotionStatus(pricing.getStatus());
            response.setPromotionStockLimit(pricing.getStockLimit());
            response.setPromotionAvailableStock(pricing.getAvailableStock());
            response.setPromotionPerUserLimit(pricing.getPerUserLimit());
            response.setOnPromotion(pricing.getFinalUnitPrice().compareTo(response.getOriginalPrice()) < 0);
        }

        return response;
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

        try {
            savedVariants.forEach(variant -> {
                ProductPriceEvent event = ProductPriceEvent.builder()
                        .variantId(variant.getVariantId())
                        .price(variant.getPrice())
                        .build();

                productPriceProducer.publishPriceSync(event);
            });
            log.info("Sent {} price sync events to Order Service", savedVariants.size());
        } catch (Exception e) {
            log.error("Failed to send price sync event", e);
        }
        return savedVariants.stream()
                .map(variantMapper::toProductVariantResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public boolean decreaseStockForOrder(List<OrderEvent.Item> items) {
        try {
            reserveStock(items);
            return true;
        } catch (AppException exception) {
            return false;
        }
    }

    @Transactional
    public void reserveStock(List<OrderEvent.Item> items) {
        for (OrderEvent.Item item : items) {
            ProductVariant variant = variantRepository
                    .findByIdWithLock(item.variantId())
                    .orElseThrow(() -> new AppException(ErrorCode.VARIANT_NOT_FOUND));

            Integer currentStock = variant.getStockQuantity();
            Integer requestQuantity = item.quantity();
            log.info(
                    "Reserve stock check variantId={}, currentStock={}, requestQuantity={}",
                    item.variantId(),
                    currentStock,
                    requestQuantity);

            if (currentStock == null || requestQuantity == null || currentStock < requestQuantity) {
                log.warn(
                        "Out of stock for variant: {}, currentStock={}, requestQuantity={}",
                        item.variantId(),
                        currentStock,
                        requestQuantity);
                throw new AppException(ErrorCode.STOCK_NOT_ENOUGH);
            }

            variant.setStockQuantity(currentStock - requestQuantity);
            variantRepository.save(variant);
        }
    }

    @Transactional
    public void releaseStock(List<OrderEvent.Item> items) {
        for (OrderEvent.Item item : items) {
            ProductVariant variant = variantRepository
                    .findByIdWithLock(item.variantId())
                    .orElseThrow(() -> new AppException(ErrorCode.VARIANT_NOT_FOUND));

            variant.setStockQuantity(variant.getStockQuantity() + item.quantity());
            variantRepository.save(variant);
        }
    }
}
