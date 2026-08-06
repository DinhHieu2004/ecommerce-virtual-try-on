package com.xps.search.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.data.elasticsearch.client.elc.ElasticsearchAggregation;
import org.springframework.data.elasticsearch.client.elc.ElasticsearchAggregations;
import org.springframework.data.elasticsearch.core.SearchHit;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.stereotype.Service;

import com.xps.search.client.ProfileClient;
import com.xps.search.client.VendorClient;
import com.xps.search.dto.document.ProductDocument;
import com.xps.search.dto.document.ShopDocument;
import com.xps.search.dto.request.ProductSearchCriteria;
import com.xps.search.dto.response.PageResponse;
import com.xps.search.dto.response.ProductSearchResponse;
import com.xps.search.dto.response.ProductSearchResult;
import com.xps.search.dto.response.SearchResponse;
import com.xps.search.dto.response.ShopSearchResponse;
import com.xps.search.repository.ProductDocumentRepository;
import com.xps.search.repository.ShopDocumentRepository;

import co.elastic.clients.elasticsearch._types.aggregations.Aggregate;
import co.elastic.clients.elasticsearch._types.aggregations.StatsAggregate;
import co.elastic.clients.elasticsearch._types.aggregations.StringTermsAggregate;
import co.elastic.clients.elasticsearch._types.aggregations.StringTermsBucket;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class SearchQueryService {
    private final ProductDocumentRepository productRepository;
    private final ShopDocumentRepository shopRepository;
    private final ProductFacetResolver facetResolver;
    private final ProfileClient profileClient;
    private final VendorClient vendorClient;

    public SearchResponse search(String keyword) {
        ProductSearchResult productSearchResult = searchProducts(ProductSearchCriteria.builder()
                .keyword(keyword)
                .page(0)
                .size(20)
                .facetFields(facetResolver.resolveFacetFields(keyword, null))
                .build());

        return SearchResponse.builder()
                .products(productSearchResult.getProducts())
                .shops(searchShops(keyword))
                .build();
    }

    public ProductSearchResult searchProducts(ProductSearchCriteria criteria) {
        Set<String> facetFields = new LinkedHashSet<>();
        if (criteria != null && criteria.getFacetFields() != null) {
            facetFields.addAll(criteria.getFacetFields());
        }
        facetFields.addAll(facetResolver.resolveFacetFields(
                criteria == null ? null : criteria.getKeyword(), criteria == null ? null : criteria.getCategory()));

        ProductSearchCriteria effectiveCriteria = ProductSearchCriteria.builder()
                .keyword(criteria == null ? null : criteria.getKeyword())
                .category(criteria == null ? null : criteria.getCategory())
                .minPrice(criteria == null ? null : criteria.getMinPrice())
                .maxPrice(criteria == null ? null : criteria.getMaxPrice())
                .rating(criteria == null ? null : criteria.getRating())
                .brands(criteria == null ? null : criteria.getBrands())
                .locations(criteria == null ? null : criteria.getLocations())
                .attributes(criteria == null ? null : criteria.getAttributes())
                .page(criteria == null ? 0 : Math.max(criteria.getPage(), 0))
                .size(criteria == null ? 20 : Math.max(criteria.getSize(), 1))
                .facetFields(facetFields)
                .build();

        SearchHits<ProductDocument> searchHits = productRepository.searchByCriteria(effectiveCriteria);
        List<ProductSearchResponse> products = searchHits.getSearchHits().stream()
                .map(SearchHit::getContent)
                .map(this::toProductResponse)
                .toList();

        Map<String, List<String>> filters = extractFilters(searchHits, facetFields);
        BigDecimal[] priceRange = extractPriceRange(searchHits);
        BigDecimal[] ratingRange = extractRatingRange(searchHits);

        return ProductSearchResult.builder()
                .products(products)
                .filters(filters)
                .minPrice(priceRange[0])
                .maxPrice(priceRange[1])
                .minRating(ratingRange[0])
                .maxRating(ratingRange[1])
                .build();
    }

    public List<ShopSearchResponse> searchShops(String keyword) {
        return shopRepository.searchByKeyword(keyword).stream()
                .map(this::toShopResponse)
                .toList();
    }

    public List<String> getFollowedUserIds() {
        var response = profileClient.getFollowing();
        if (response == null || response.getResult() == null) {
            return List.of("RESPONSE_OR_RESULT_NULL");
        }

        return response.getResult().stream()
                .filter(obj -> obj instanceof Map)
                .map(obj -> (Map<?, ?>) obj)
                .map(map -> (String) map.get("userId"))
                .filter(userId -> userId != null && !userId.isBlank())
                .toList();
    }

    public PageResponse<ProductSearchResponse> findFollowedProducts(int page, int size) {
        try {
            log.info("Fetching followed products...");
            int pageSize = Math.max(size, 1);
            int pageIndex = Math.max(page - 1, 0);
            var response = profileClient.getFollowing();
            if (response == null || response.getResult() == null) {
                log.warn("Profile service returned null or empty result");
                return emptyPage(pageIndex + 1, pageSize);
            }

            log.info(
                    "Profile service returned {} followed profiles",
                    response.getResult().size());
            List<String> ownerIds = response.getResult().stream()
                    .filter(obj -> obj instanceof Map)
                    .map(obj -> (Map<?, ?>) obj)
                    .map(map -> (String) map.get("userId"))
                    .filter(userId -> userId != null && !userId.isBlank())
                    .toList();

            log.info("Extracted ownerIds: {}", ownerIds);

            if (ownerIds.isEmpty()) {
                log.info("No ownerIds to search for");
                return emptyPage(pageIndex + 1, pageSize);
            }

            List<String> shopIds = resolveFollowedShopIds(ownerIds);
            SearchHits<ProductDocument> documents =
                    productRepository.searchByOwnerIdsOrShopIds(ownerIds, shopIds, pageIndex, pageSize);
            log.info("Found {} products for ownerIds {} and shopIds {}", documents.getTotalHits(), ownerIds, shopIds);

            return PageResponse.<ProductSearchResponse>builder()
                    .currentPage(pageIndex + 1)
                    .totalPages((int) Math.ceil((double) documents.getTotalHits() / pageSize))
                    .pageSize(pageSize)
                    .totalElements(documents.getTotalHits())
                    .data(documents.getSearchHits().stream()
                            .map(SearchHit::getContent)
                            .map(this::toProductResponse)
                            .toList())
                    .build();
        } catch (Exception ex) {
            log.error("Error finding followed products: {}", ex.getMessage(), ex);
            return emptyPage(Math.max(page, 1), Math.max(size, 1));
        }
    }

    private List<String> resolveFollowedShopIds(List<String> ownerIds) {
        try {
            var response = vendorClient.getShopsByOwnerIds(ownerIds);
            if (response == null || response.getResult() == null) {
                return List.of();
            }

            return response.getResult().stream()
                    .filter(shop -> shop != null
                            && shop.getShopId() != null
                            && !shop.getShopId().isBlank())
                    .map(shop -> shop.getShopId().trim())
                    .distinct()
                    .toList();
        } catch (Exception ex) {
            log.warn("Unable to resolve followed shop ids for ownerIds={}", ownerIds, ex);
            return List.of();
        }
    }

    private PageResponse<ProductSearchResponse> emptyPage(int page, int size) {
        return PageResponse.<ProductSearchResponse>builder()
                .currentPage(page)
                .totalPages(0)
                .pageSize(size)
                .totalElements(0)
                .data(List.of())
                .build();
    }

    private ProductSearchResponse toProductResponse(ProductDocument document) {
        return ProductSearchResponse.builder()
                .productId(document.getProductId())
                .shopId(document.getShopId())
                .name(document.getName())
                .category(document.getCategory())
                .brand(document.getBrand())
                .location(document.getLocation())
                .imageUrl(document.getImageUrl())
                .priceFrom(document.getPriceFrom())
                .originalPriceFrom(document.getOriginalPriceFrom())
                .onPromotion(document.getOnPromotion())
                .promotionType(document.getPromotionType())
                .ratingCount(document.getRatingCount())
                .ratingAverage(document.getRatingAverage())
                .attributes(document.getAttributes())
                .build();
    }

    private ShopSearchResponse toShopResponse(ShopDocument document) {
        return ShopSearchResponse.builder()
                .shopId(document.getShopId())
                .shopName(document.getShopName())
                .categories(document.getCategories())
                .keywords(document.getKeywords())
                .topProducts(document.getTopProducts())
                .build();
    }

    private Map<String, List<String>> extractFilters(SearchHits<ProductDocument> searchHits, Set<String> facetFields) {
        Map<String, List<String>> filters = new LinkedHashMap<>();
        if (searchHits == null || !searchHits.hasAggregations()) {
            return filters;
        }

        if (!(searchHits.getAggregations() instanceof ElasticsearchAggregations aggregations)) {
            return filters;
        }

        appendTermsFilter(filters, "brand", aggregations.get("brand"));
        appendTermsFilter(filters, "location", aggregations.get("location"));
        for (String facetField : facetFields) {
            appendTermsFilter(filters, facetField, aggregations.get(facetField));
        }
        return filters;
    }

    private void appendTermsFilter(
            Map<String, List<String>> filters, String key, ElasticsearchAggregation aggregationContainer) {
        if (key == null || key.isBlank() || aggregationContainer == null) {
            return;
        }

        Aggregate aggregate = aggregationContainer.aggregation().getAggregate();
        if (!aggregate.isSterms()) {
            return;
        }

        StringTermsAggregate termsAggregate = aggregate.sterms();
        List<String> values = new ArrayList<>();
        for (StringTermsBucket bucket : termsAggregate.buckets().array()) {
            if (bucket != null && bucket.key() != null && bucket.key().isString()) {
                String value = bucket.key().stringValue();
                if (value != null && !value.isBlank()) {
                    values.add(value);
                }
            }
        }

        if (!values.isEmpty()) {
            filters.put(key, values);
        }
    }

    private BigDecimal[] extractPriceRange(SearchHits<ProductDocument> searchHits) {
        BigDecimal min = null;
        BigDecimal max = null;
        if (searchHits != null
                && searchHits.hasAggregations()
                && searchHits.getAggregations() instanceof ElasticsearchAggregations aggregations) {
            min = toBigDecimal(aggregations.get("priceStats"), true);
            max = toBigDecimal(aggregations.get("priceStats"), false);
        }
        return new BigDecimal[] {min, max};
    }

    private BigDecimal[] extractRatingRange(SearchHits<ProductDocument> searchHits) {
        BigDecimal min = null;
        BigDecimal max = null;
        if (searchHits != null
                && searchHits.hasAggregations()
                && searchHits.getAggregations() instanceof ElasticsearchAggregations aggregations) {
            min = toBigDecimal(aggregations.get("ratingStats"), true);
            max = toBigDecimal(aggregations.get("ratingStats"), false);
        }
        return new BigDecimal[] {min, max};
    }

    private BigDecimal toBigDecimal(ElasticsearchAggregation aggregation, boolean min) {
        if (aggregation == null) {
            return null;
        }

        Aggregate aggregate = aggregation.aggregation().getAggregate();
        if (!aggregate.isStats()) {
            return null;
        }

        StatsAggregate stats = aggregate.stats();
        double value = min ? stats.min() : stats.max();
        if (Double.isNaN(value) || Double.isInfinite(value)) {
            return null;
        }
        return BigDecimal.valueOf(value);
    }
}
