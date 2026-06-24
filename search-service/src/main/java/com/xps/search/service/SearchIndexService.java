package com.xps.search.service;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.search.client.ProductClient;
import com.xps.search.client.VendorClient;
import com.xps.search.dto.document.ProductDocument;
import com.xps.search.dto.document.ShopDocument;
import com.xps.search.dto.event.ProductEvent;
import com.xps.search.dto.productapi.ProductAttributeResponse;
import com.xps.search.dto.productapi.ProductImageResponse;
import com.xps.search.dto.productapi.ProductResponse;
import com.xps.search.dto.productapi.ProductVariantResponse;
import com.xps.search.repository.ProductDocumentRepository;
import com.xps.search.repository.ShopDocumentRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class SearchIndexService {
    private final ProductDocumentRepository productRepository;
    private final ShopDocumentRepository shopRepository;
    private final ProductClient productClient;
    private final VendorClient vendorClient;
    private final ObjectMapper objectMapper;

    public void handleProductCreated(String payload) {
        upsertProduct(parseEvent(payload));
    }

    public void handleProductUpdated(String payload) {
        upsertProduct(parseEvent(payload));
    }

    public void handleProductDeleted(String payload) {
        ProductEvent event = parseEvent(payload);
        if (event == null || isBlank(event.productId())) {
            return;
        }

        String shopId = firstNonBlank(
                event.shopId(),
                productRepository
                        .findById(event.productId())
                        .map(ProductDocument::getShopId)
                        .orElse(null));

        productRepository.deleteById(event.productId());
        if (!isBlank(shopId)) {
            rebuildShopProfile(shopId);
        }
    }

    public void upsertProductDocument(ProductDocument document) {
        if (document == null || isBlank(document.getProductId()) || isBlank(document.getShopId())) {
            return;
        }

        productRepository.save(document);
    }

    public void upsertProduct(ProductEvent event) {
        if (event == null || isBlank(event.productId())) {
            return;
        }

        ProductResponse product = fetchProduct(event.productId());
        if (product == null) {
            log.warn(
                    "Skip product index update because product details cannot be loaded for productId={}",
                    event.productId());
            return;
        }

        ProductDocument document = buildProductDocument(product);
        upsertProductDocument(document);
        rebuildShopProfile(document.getShopId());
    }

    public void rebuildShopProfile(String shopId) {
        List<ProductDocument> products = productRepository.findByShopId(shopId);
        if (products.isEmpty()) {
            shopRepository.deleteById(shopId);
            return;
        }

        String shopName = resolveShopName(shopId);
        List<String> categories = distinctValues(
                products.stream().map(ProductDocument::getCategory).toList());
        List<String> topProducts = distinctValues(products.stream()
                .sorted(Comparator.comparing(
                                ProductDocument::getUpdatedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                        .reversed())
                .map(ProductDocument::getName)
                .toList());
        if (topProducts.size() > 5) {
            topProducts = topProducts.subList(0, 5);
        }
        List<String> keywords = buildKeywords(products);

        ShopDocument document = ShopDocument.builder()
                .shopId(shopId)
                .shopName(shopName)
                .categories(categories)
                .keywords(keywords)
                .topProducts(topProducts)
                .updatedAt(Instant.now())
                .build();

        shopRepository.save(document);
    }

    public void clearIndexes() {
        productRepository.deleteAll();
        shopRepository.deleteAll();
    }

    private String resolveShopName(String shopId) {
        try {
            var response = vendorClient.getShopById(shopId);
            if (response != null
                    && response.getResult() != null
                    && !isBlank(response.getResult().getName())) {
                return response.getResult().getName();
            }
        } catch (Exception ex) {
            log.debug("Unable to resolve shop name for shopId={}", shopId, ex);
        }

        return shopRepository
                .findById(shopId)
                .map(ShopDocument::getShopName)
                .filter(name -> !isBlank(name))
                .orElse(shopId);
    }

    private ProductEvent parseEvent(String payload) {
        if (payload == null || payload.isBlank()) {
            return null;
        }

        try {
            JsonNode root = objectMapper.readTree(payload);
            return new ProductEvent(
                    firstNonBlank(text(root, "productId", "id", "request.productId")),
                    firstNonBlank(text(root, "shopId", "request.shopId")),
                    firstNonBlank(text(
                            root,
                            "name",
                            "productName",
                            "request.name",
                            "request.productName",
                            "request.product_name")),
                    firstNonBlank(text(root, "description", "request.description")),
                    firstNonBlank(text(
                            root,
                            "category",
                            "categoryName",
                            "categoryId",
                            "request.category",
                            "request.categoryName",
                            "request.categoryId",
                            "request.category.categoryName")));
        } catch (IOException ex) {
            log.warn("Failed to parse product event payload", ex);
            return null;
        }
    }

    private List<String> buildKeywords(List<ProductDocument> products) {
        Set<String> values = new LinkedHashSet<>();
        for (ProductDocument product : products) {
            addTokens(values, product.getName());
            addTokens(values, product.getCategory());
            addTokens(values, product.getBrand());
            addTokens(values, product.getLocation());
            if (product.getAttributes() != null) {
                for (Object value : product.getAttributes().values()) {
                    addTokens(values, value == null ? null : value.toString());
                }
            }
        }
        return new ArrayList<>(values);
    }

    public ProductDocument buildProductDocument(ProductResponse product) {
        if (product == null || isBlank(product.getProductId()) || isBlank(product.getShopId())) {
            return null;
        }

        List<ProductVariantResponse> variants = product.getVariants() == null ? List.of() : product.getVariants();
        BigDecimal originalMinPrice = null;
        BigDecimal discountedMinPrice = null;
        String promotionType = null;
        Boolean onPromotion = Boolean.FALSE;

        for (ProductVariantResponse variant : variants) {
            if (variant == null || variant.getPrice() == null) {
                continue;
            }

            BigDecimal originalPrice =
                    variant.getOriginalPrice() == null ? variant.getPrice() : variant.getOriginalPrice();
            BigDecimal finalPrice = variant.getPrice();

            if (originalMinPrice == null || originalPrice.compareTo(originalMinPrice) < 0) {
                originalMinPrice = originalPrice;
            }
            if (discountedMinPrice == null || finalPrice.compareTo(discountedMinPrice) < 0) {
                discountedMinPrice = finalPrice;
                promotionType = variant.getPromotionType();
                onPromotion = Boolean.TRUE.equals(variant.getOnPromotion())
                        || (variant.getOriginalPrice() != null
                                && variant.getOriginalPrice().compareTo(finalPrice) > 0);
            }
        }

        Map<String, Object> attributes = new LinkedHashMap<>();
        if (product.getAttributes() != null) {
            for (ProductAttributeResponse attribute : product.getAttributes()) {
                if (attribute == null
                        || isBlank(attribute.getAttributeName())
                        || isBlank(attribute.getAttributeValue())) {
                    continue;
                }
                attributes.put(attribute.getAttributeName(), attribute.getAttributeValue());
            }
        }

        String imageUrl = null;
        if (product.getImages() != null) {
            imageUrl = product.getImages().stream()
                    .filter(image -> image != null && !isBlank(image.getImageUrl()))
                    .sorted(Comparator.comparing(
                            ProductImageResponse::getDisplayOrder, Comparator.nullsLast(Comparator.naturalOrder())))
                    .map(ProductImageResponse::getImageUrl)
                    .findFirst()
                    .orElse(null);
        }

        String location =
                resolveShopLocation(product.getShopId(), firstNonBlank(product.getOriginCountry(), "unknown"));

        return ProductDocument.builder()
                .productId(product.getProductId())
                .shopId(product.getShopId())
                .ownerId(product.getUserId())
                .name(product.getProductName())
                .description(product.getDescription())
                .category(
                        product.getCategory() == null
                                ? null
                                : product.getCategory().getCategoryName())
                .brand(product.getBrand() == null ? null : product.getBrand().getBrandName())
                .location(location)
                .imageUrl(imageUrl)
                .priceFrom(discountedMinPrice)
                .originalPriceFrom(originalMinPrice)
                .onPromotion(onPromotion)
                .promotionType(promotionType)
                .ratingCount(product.getRatingCount())
                .ratingAverage(product.getRatingAverage())
                .attributes(attributes.isEmpty() ? null : attributes)
                .updatedAt(
                        product.getUpdatedAt() == null
                                ? Instant.now()
                                : product.getUpdatedAt().toInstant())
                .build();
    }

    private String resolveShopLocation(String shopId, String fallbackLocation) {
        try {
            var response = vendorClient.getShopById(shopId);
            if (response != null
                    && response.getResult() != null
                    && !isBlank(response.getResult().getLocation())) {
                return response.getResult().getLocation().trim();
            }
        } catch (Exception ex) {
            log.debug("Unable to resolve shop location for shopId={}", shopId, ex);
        }

        return fallbackLocation;
    }

    private ProductResponse fetchProduct(String productId) {
        try {
            var response = productClient.getProductById(productId);
            if (response != null && response.getResult() != null) {
                return response.getResult();
            }
        } catch (Exception ex) {
            log.warn("Unable to load product details for productId={}", productId, ex);
        }
        return null;
    }

    private void addTokens(Set<String> values, String text) {
        if (isBlank(text)) {
            return;
        }

        String normalized = text.toLowerCase(Locale.ROOT)
                .replaceAll("[^\\p{L}\\p{Nd}]+", " ")
                .trim();
        if (normalized.isBlank()) {
            return;
        }

        for (String token : normalized.split("\\s+")) {
            if (!token.isBlank()) {
                values.add(token);
            }
        }
        values.add(normalized);
    }

    private List<String> distinctValues(List<String> values) {
        Set<String> ordered = new LinkedHashSet<>();
        for (String value : values) {
            if (!isBlank(value)) {
                ordered.add(value);
            }
        }
        return new ArrayList<>(ordered);
    }

    private String text(JsonNode root, String... paths) {
        if (root == null || paths == null) {
            return null;
        }

        for (String path : paths) {
            if (path == null || path.isBlank()) {
                continue;
            }

            JsonNode node = root;
            for (String segment : path.split("\\.")) {
                if (node == null || node.isMissingNode() || node.isNull()) {
                    node = null;
                    break;
                }
                node = node.get(segment);
            }

            if (node == null || node.isMissingNode() || node.isNull()) {
                continue;
            }

            String value = node.asText(null);
            if (!isBlank(value)) {
                return value.trim();
            }
        }

        return null;
    }

    private String firstNonBlank(String... values) {
        if (values == null) {
            return null;
        }
        for (String value : values) {
            if (!isBlank(value)) {
                return value.trim();
            }
        }
        return null;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
