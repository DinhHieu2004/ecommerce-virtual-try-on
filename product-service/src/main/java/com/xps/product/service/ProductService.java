package com.xps.product.service;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.ProductRequest;
import com.xps.product.dto.request.PromotionPricingRequest;
import com.xps.product.dto.response.ClassificationOptionResponse;
import com.xps.product.dto.response.FileResponse;
import com.xps.product.dto.response.PageResponse;
import com.xps.product.dto.response.ProductDisplayResponse;
import com.xps.product.dto.response.ProductResponse;
import com.xps.product.dto.response.PromotionPricingResponse;
import com.xps.product.dto.response.VariantOptionResponse;
import com.xps.product.entity.Product;
import com.xps.product.entity.ProductImage;
import com.xps.product.entity.ProductProgress;
import com.xps.product.entity.ProductStatus;
import com.xps.product.entity.ProductVariant;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.kafka.dto.ProductSearchEvent;
import com.xps.product.kafka.producer.ProductCreationTaskProducer;
import com.xps.product.kafka.producer.ProductSearchEventProducer;
import com.xps.product.mapper.ProductAttributeMapper;
import com.xps.product.mapper.ProductImageMapper;
import com.xps.product.mapper.ProductMapper;
import com.xps.product.mapper.ProductShippingMapper;
import com.xps.product.mapper.ProductVariantMapper;
import com.xps.product.repository.CategoryRepository;
import com.xps.product.repository.ClassificationOptionRepository;
import com.xps.product.repository.ProductAttributeRepository;
import com.xps.product.repository.ProductClassificationRepository;
import com.xps.product.repository.ProductImageRepository;
import com.xps.product.repository.ProductProgressRepository;
import com.xps.product.repository.ProductRepository;
import com.xps.product.repository.ProductShippingRepository;
import com.xps.product.repository.ProductShippingServiceRepository;
import com.xps.product.repository.ProductVariantRepository;
import com.xps.product.repository.VariantOptionRepository;
import com.xps.product.repository.httpClient.FileClient;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductService {
    private static final BigDecimal DEFAULT_RATING_AVERAGE = BigDecimal.ZERO;

    ProductRepository productRepository;
    ProductProgressRepository progressRepository;
    CategoryRepository categoryRepository;
    ProductMapper productMapper;
    ProductImageRepository productImageRepository;
    FileClient fileClient;
    ProductCreationTaskProducer productCreationTaskProducer;
    ProductSearchEventProducer productSearchEventProducer;
    ProductProgressService progressService;
    ProductVariantRepository productVariantRepository;
    PromotionPricingFacade promotionPricingFacade;
    ProductClassificationService productClassificationService;
    ProductVariantService productVariantService;
    ProductShippingProviderService productShippingProviderService;

    // Repositories and mappers for related data
    ProductAttributeRepository productAttributeRepository;
    ProductClassificationRepository productClassificationRepository;
    ClassificationOptionRepository classificationOptionRepository;
    ProductShippingRepository productShippingRepository;
    ProductShippingServiceRepository productShippingServiceRepository;
    VariantOptionRepository variantOptionRepository;

    ProductImageMapper productImageMapper;
    ProductVariantMapper productVariantMapper;
    ProductAttributeMapper productAttributeMapper;
    ProductShippingMapper productShippingMapper;

    @Transactional(readOnly = true)
    public ProductResponse getDetailProduct(String id) {
        // Load product
        Product product =
                productRepository.findByProductId(id).orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));

        // Map base product to response
        ProductResponse response = productMapper.toProductResponse(product);
        response.setRatingCount(defaultRatingCount(product));
        response.setRatingAverage(defaultRatingAverage(product));

        // Load images
        List<ProductImage> images = productImageRepository.findByProduct_ProductIdOrderByDisplayOrderAsc(id);
        List<com.xps.product.dto.response.ProductImageResponse> imageResponses =
                images.stream().map(productImageMapper::toProductImageResponse).collect(Collectors.toList());
        response.setImages(imageResponses);

        // Load variants
        List<ProductVariant> variants = productVariantRepository.findByProduct_ProductId(id);
        List<com.xps.product.dto.response.ProductVariantResponse> variantResponses = variants.stream()
                .map(productVariantMapper::toProductVariantResponse)
                .collect(Collectors.toList());
        Map<String, PromotionPricingResponse.ItemPricing> pricingByVariantId = promotionPricingFacade.quoteByVariantId(
                variants.stream().map(this::toPromotionPricingItem).toList());

        // Map variant options (each ProductVariant -> ProductVariantResponse.options)
        for (int i = 0; i < variants.size(); i++) {
            ProductVariant variant = variants.get(i);
            com.xps.product.dto.response.ProductVariantResponse vr = variantResponses.get(i);
            applyPromotion(vr, pricingByVariantId.get(variant.getVariantId()));

            List<VariantOptionResponse> optionResponses = variant.getVariantOptions() == null
                    ? List.of()
                    : variant.getVariantOptions().stream()
                            .map(vo -> new VariantOptionResponse(
                                    vo.getVariantOptionId(),
                                    new ClassificationOptionResponse(
                                            vo.getOption() == null
                                                    ? null
                                                    : vo.getOption().getOptionId(),
                                            vo.getOption() == null
                                                    ? null
                                                    : vo.getOption().getOptionName(),
                                            vo.getOption() == null
                                                    ? null
                                                    : vo.getOption().getOptionImage(),
                                            vo.getOption() == null
                                                    ? null
                                                    : vo.getOption().getDisplayOrder())))
                            .collect(Collectors.toList());

            vr.setOptions(optionResponses);
        }

        response.setVariants(variantResponses);

        // Load attributes
        List<com.xps.product.entity.ProductAttribute> attributes =
                productAttributeRepository.findByProduct_ProductId(id);
        List<com.xps.product.dto.response.ProductAttributeResponse> attributeResponses = attributes.stream()
                .map(productAttributeMapper::toProductAttributeResponse)
                .collect(Collectors.toList());
        response.setAttributes(attributeResponses);

        // Load classifications
        List<com.xps.product.entity.ProductClassification> classifications =
                productClassificationRepository.findByProduct_ProductId(id);
        List<com.xps.product.dto.response.ProductClassificationResponse> classificationResponses =
                classifications.stream()
                        .map(c -> {
                            com.xps.product.dto.response.ProductClassificationResponse pr =
                                    new com.xps.product.dto.response.ProductClassificationResponse();
                            pr.setClassificationId(c.getClassificationId());
                            pr.setClassificationName(c.getClassificationName());
                            pr.setClassificationLevel(com.xps.product.dto.response.ClassificationLevelResponse.valueOf(
                                    c.getClassificationLevel().name()));
                            // map options
                            List<com.xps.product.dto.response.ClassificationOptionResponse> opts = c.getOptions()
                                            == null
                                    ? List.of()
                                    : c.getOptions().stream()
                                            .map(o ->
                                                    com.xps.product.dto.response.ClassificationOptionResponse.builder()
                                                            .optionId(o.getOptionId())
                                                            .optionName(o.getOptionName())
                                                            .optionImage(o.getOptionImage())
                                                            .displayOrder(o.getDisplayOrder())
                                                            .build())
                                            .collect(Collectors.toList());
                            pr.setOptions(opts);
                            return pr;
                        })
                        .collect(Collectors.toList());
        response.setClassifications(classificationResponses);

        // Load shipping
        var shippingOpt = productShippingRepository.findByProduct_ProductId(id);
        shippingOpt.ifPresent(
                shipping -> response.setShipping(productShippingMapper.toProductShippingResponse(shipping)));

        response.setShippingProviders(productShippingProviderService.getShippingProviders(id));

        return response;
    }

    public PageResponse<ProductDisplayResponse> getAllProduct(int page, int size) {
        Sort sort = Sort.by("createdAt").descending();
        Pageable pageable = PageRequest.of(page - 1, size, sort);
        var pageData = productRepository.findAll(pageable);
        return buildProductDisplayPage(pageData, page);
    }

    public PageResponse<ProductDisplayResponse> getProductsByShopId(String shopId, int page, int size) {
        Sort sort = Sort.by("createdAt").descending();
        Pageable pageable = PageRequest.of(page - 1, size, sort);
        var pageData = productRepository.findByShopId(shopId, pageable);
        return buildProductDisplayPage(pageData, page);
    }

    private PageResponse<ProductDisplayResponse> buildProductDisplayPage(
            org.springframework.data.domain.Page<Product> pageData, int page) {
        List<String> productIds =
                pageData.getContent().stream().map(Product::getProductId).toList();

        List<ProductImage> images = productImageRepository.findFirstImages(productIds);

        Map<String, String> imageMap = images.stream()
                .collect(Collectors.toMap(img -> img.getProduct().getProductId(), ProductImage::getImageUrl));
        List<ProductVariant> variants =
                productIds.isEmpty() ? List.of() : productVariantRepository.findByProduct_ProductIdIn(productIds);
        Map<String, PromotionPricingResponse.ItemPricing> pricingByVariantId = promotionPricingFacade.quoteByVariantId(
                variants.stream().map(this::toPromotionPricingItem).toList());
        Map<String, List<ProductVariant>> variantsByProductId = variants.stream()
                .collect(Collectors.groupingBy(variant -> variant.getProduct().getProductId()));

        List<ProductDisplayResponse> data = pageData.getContent().stream()
                .map(p -> toProductDisplayResponse(
                        p,
                        imageMap.get(p.getProductId()),
                        variantsByProductId.get(p.getProductId()),
                        pricingByVariantId))
                .toList();
        return PageResponse.<ProductDisplayResponse>builder()
                .currentPage(page)
                .pageSize(pageData.getSize())
                .totalPages(pageData.getTotalPages())
                .totalElements(pageData.getTotalElements())
                .data(data)
                .build();
    }

    @Transactional
    public ProductResponse createProduct(
            ProductRequest productRequest, MultipartFile[] productImages, Map<String, MultipartFile> variantImages) {

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String userId = authentication.getName();

        Product product = productMapper.toProduct(productRequest);
        product.setStatus(ProductStatus.creating);
        product.setUserId(userId);
        product = productRepository.save(product);
        Product savedProduct = product;

        ProductProgress productProgress =
                ProductProgress.builder().productId(product.getProductId()).build();
        ProductProgress.builder().productId(product.getProductId()).build();
        progressRepository.save(productProgress);

        progressService.initProgress(product.getProductId());

        productShippingProviderService.syncShippingProviders(
                product.getProductId(), productRequest.getShippingProviderIds());

        List<String> uploadedProductImages = uploadProductImages(productImages);

        Map<String, String> uploadedVariantImages = uploadVariantImages(variantImages);

        productCreationTaskProducer.publishCreationTask(
                productRequest, savedProduct.getProductId(), uploadedProductImages, uploadedVariantImages);
        publishAfterCommit(
                () -> productSearchEventProducer.publishCreated(buildSearchEvent(savedProduct, productRequest)));

        return productMapper.toProductResponse(savedProduct);
    }

    @Transactional
    public ProductResponse updateProduct(String productId, ProductRequest productRequest) {
        return updateProduct(productId, productRequest, null, null);
    }

    @Transactional
    public ProductResponse updateProduct(
            String productId,
            ProductRequest productRequest,
            MultipartFile[] productImages,
            Map<String, MultipartFile> variantImages) {
        Product existing = productRepository
                .findByProductId(productId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));

        Map<String, String> existingVariantImages = productVariantRepository.findByProduct_ProductId(productId).stream()
                .filter(variant -> variant.getSku() != null && !variant.getSku().isBlank())
                .filter(variant -> variant.getVariantImage() != null
                        && !variant.getVariantImage().isBlank())
                .collect(Collectors.toMap(
                        ProductVariant::getSku, ProductVariant::getVariantImage, (left, right) -> left));

        List<String> uploadedProductImages = uploadProductImages(productImages);
        Map<String, String> uploadedVariantImages =
                mergeVariantImageMaps(existingVariantImages, uploadVariantImages(variantImages));

        Product updated = productMapper.toProduct(productRequest);
        updated.setProductId(existing.getProductId());
        updated.setUserId(existing.getUserId());
        updated.setStatus(existing.getStatus());
        updated.setRatingCount(existing.getRatingCount());
        updated.setRatingTotal(existing.getRatingTotal());
        updated.setRatingAverage(existing.getRatingAverage());
        updated.setCreatedAt(existing.getCreatedAt());

        Product savedProduct = productRepository.save(updated);

        syncRelatedData(savedProduct.getProductId(), productRequest, uploadedProductImages, uploadedVariantImages);

        publishAfterCommit(
                () -> productSearchEventProducer.publishUpdated(buildSearchEvent(savedProduct, productRequest)));

        return getDetailProduct(savedProduct.getProductId());
    }

    @Transactional
    public void deleteProduct(String productId) {
        Product product = productRepository
                .findByProductId(productId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_FOUND));
        ProductSearchEvent event = buildSearchEvent(product, null);

        productShippingRepository.deleteByProduct_ProductId(productId);
        productShippingServiceRepository.deleteByProduct_ProductId(productId);
        productAttributeRepository.deleteByProduct_ProductId(productId);
        variantOptionRepository.deleteByVariant_Product_ProductId(productId);
        classificationOptionRepository.deleteByClassification_Product_ProductId(productId);
        productClassificationRepository.deleteByProduct_ProductId(productId);
        productImageRepository.deleteByProduct_ProductId(productId);
        productVariantRepository.deleteByProduct_ProductId(productId);
        progressRepository.deleteByProductId(productId);
        productRepository.delete(product);

        publishAfterCommit(() -> productSearchEventProducer.publishDeleted(event));
    }

    private void syncRelatedData(
            String productId,
            ProductRequest request,
            List<String> productImageUrls,
            Map<String, String> variantImageUrls) {
        if (request == null) {
            return;
        }

        if (request.getShippingProviderIds() != null) {
            productShippingProviderService.syncShippingProviders(productId, request.getShippingProviderIds());
        }

        if (request.getShipping() != null) {
            productShippingRepository.deleteByProduct_ProductId(productId);
            var shipping = productShippingMapper.toProductShipping(request.getShipping());
            shipping.setProduct(productRepository.getReferenceById(productId));
            productShippingRepository.save(shipping);
        }

        if (productImageUrls != null && !productImageUrls.isEmpty()) {
            productImageRepository.deleteByProduct_ProductId(productId);
            var productRef = productRepository.getReferenceById(productId);
            List<ProductImage> imageEntities = IntStream.range(0, productImageUrls.size())
                    .mapToObj(index -> ProductImage.builder()
                            .product(productRef)
                            .imageUrl(productImageUrls.get(index))
                            .imageType(com.xps.product.entity.ImageType.gallery)
                            .displayOrder(index + 1)
                            .build())
                    .toList();
            productImageRepository.saveAll(imageEntities);
        }

        if (request.getAttributes() != null) {
            productAttributeRepository.deleteByProduct_ProductId(productId);
            var productRef = productRepository.getReferenceById(productId);
            productAttributeRepository.saveAll(request.getAttributes().stream()
                    .map(productAttributeMapper::toProductAttribute)
                    .peek(attribute -> attribute.setProduct(productRef))
                    .toList());
        }

        if (request.getClassifications() != null) {
            variantOptionRepository.deleteByVariant_Product_ProductId(productId);
            classificationOptionRepository.deleteByClassification_Product_ProductId(productId);
            productClassificationRepository.deleteByProduct_ProductId(productId);
            productClassificationService.createClassifications(productId, request.getClassifications());
        }

        if (request.getVariants() != null) {
            productVariantRepository.deleteByProduct_ProductId(productId);
            productVariantService.createVariants(
                    productId,
                    request.getVariants(),
                    variantImageUrls == null ? Collections.emptyMap() : variantImageUrls);
        }
    }

    private Map<String, String> mergeVariantImageMaps(Map<String, String> existing, Map<String, String> uploaded) {
        if ((existing == null || existing.isEmpty()) && (uploaded == null || uploaded.isEmpty())) {
            return Collections.emptyMap();
        }

        Map<String, String> merged = existing == null ? new java.util.HashMap<>() : new java.util.HashMap<>(existing);
        if (uploaded != null && !uploaded.isEmpty()) {
            merged.putAll(uploaded);
        }
        return merged;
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
            return IntStream.range(0, result.size()).boxed().collect(Collectors.toMap(i -> skus[i], i -> result.get(i)
                    .getUrl()));

        } catch (Exception e) {
            log.error("Upload variant images failed during creation. Rollbacking DB transaction.", e);
            throw new AppException(ErrorCode.UPLOAD_IMAGE_FAILED);
        }
    }

    private Integer defaultRatingCount(Product product) {
        return product.getRatingCount() == null ? 0 : product.getRatingCount();
    }

    private BigDecimal defaultRatingAverage(Product product) {
        return product.getRatingAverage() == null ? DEFAULT_RATING_AVERAGE : product.getRatingAverage();
    }

    private PromotionPricingRequest.Item toPromotionPricingItem(ProductVariant variant) {
        return PromotionPricingRequest.Item.builder()
                .productId(variant.getProduct().getProductId())
                .variantId(variant.getVariantId())
                .unitPrice(variant.getPrice())
                .quantity(1)
                .build();
    }

    private void applyPromotion(
            com.xps.product.dto.response.ProductVariantResponse response,
            PromotionPricingResponse.ItemPricing pricing) {
        response.setOriginalPrice(response.getPrice());
        if (pricing == null || pricing.getFinalUnitPrice() == null || pricing.getPromotionId() == null) {
            response.setOnPromotion(false);
            return;
        }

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

    private ProductDisplayResponse toProductDisplayResponse(
            Product product,
            String imageUrl,
            List<ProductVariant> variants,
            Map<String, PromotionPricingResponse.ItemPricing> pricingByVariantId) {
        BigDecimal originalMinPrice = null;
        BigDecimal discountedMinPrice = null;
        PromotionPricingResponse.ItemPricing winningPricing = null;

        for (ProductVariant variant : variants == null ? List.<ProductVariant>of() : variants) {
            BigDecimal originalPrice = variant.getPrice();
            PromotionPricingResponse.ItemPricing pricing = pricingByVariantId.get(variant.getVariantId());
            BigDecimal finalPrice = pricing != null && pricing.getFinalUnitPrice() != null
                    ? pricing.getFinalUnitPrice()
                    : originalPrice;

            if (originalMinPrice == null || originalPrice.compareTo(originalMinPrice) < 0) {
                originalMinPrice = originalPrice;
            }
            if (discountedMinPrice == null || finalPrice.compareTo(discountedMinPrice) < 0) {
                discountedMinPrice = finalPrice;
                winningPricing = pricing;
            }
        }

        boolean onPromotion = originalMinPrice != null
                && discountedMinPrice != null
                && discountedMinPrice.compareTo(originalMinPrice) < 0;

        return ProductDisplayResponse.builder()
                .productId(product.getProductId())
                .productName(product.getProductName())
                .imageUrl(imageUrl)
                .priceFrom(discountedMinPrice)
                .originalPriceFrom(originalMinPrice)
                .onPromotion(onPromotion)
                .promotionType(winningPricing == null ? null : winningPricing.getPromotionType())
                .discountType(winningPricing == null ? null : winningPricing.getDiscountType())
                .discountValue(winningPricing == null ? null : winningPricing.getDiscountValue())
                .promotionStartTime(winningPricing == null ? null : winningPricing.getStartTime())
                .promotionEndTime(winningPricing == null ? null : winningPricing.getEndTime())
                .promotionStatus(winningPricing == null ? null : winningPricing.getStatus())
                .ratingCount(defaultRatingCount(product))
                .ratingAverage(defaultRatingAverage(product))
                .build();
    }

    private ProductSearchEvent buildSearchEvent(Product product, ProductRequest request) {
        String categoryName = null;
        if (request != null && request.getCategoryId() != null) {
            categoryName = categoryRepository
                    .findById(request.getCategoryId())
                    .map(category -> category.getCategoryName())
                    .orElse(request.getCategoryId());
        } else if (product.getCategory() != null) {
            categoryName = product.getCategory().getCategoryName();
        }

        return ProductSearchEvent.builder()
                .productId(product.getProductId())
                .shopId(product.getShopId())
                .name(
                        request != null && request.getProductName() != null
                                ? request.getProductName()
                                : product.getProductName())
                .description(
                        request != null && request.getDescription() != null
                                ? request.getDescription()
                                : product.getDescription())
                .category(categoryName)
                .build();
    }

    private void publishAfterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
            return;
        }

        action.run();
    }
}
