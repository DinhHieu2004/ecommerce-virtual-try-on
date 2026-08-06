package com.xps.search.controller;

import java.util.List;

import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.xps.search.dto.ApiResponse;
import com.xps.search.dto.request.ProductSearchCriteria;
import com.xps.search.dto.response.*;
import com.xps.search.service.SearchQueryService;
import com.xps.search.service.SearchReindexService;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/search")
public class SearchController {
    private final SearchQueryService searchQueryService;
    private final SearchReindexService searchReindexService;

    @GetMapping
    public ApiResponse<SearchResponse> search(@RequestParam(value = "keyword", defaultValue = "") String keyword) {
        return ApiResponse.<SearchResponse>builder()
                .result(searchQueryService.search(keyword))
                .build();
    }

    @GetMapping("/products")
    public ApiResponse<ProductSearchResult> searchProducts(@RequestParam MultiValueMap<String, String> params) {
        return ApiResponse.<ProductSearchResult>builder()
                .result(searchQueryService.searchProducts(toCriteria(params)))
                .build();
    }

    @GetMapping("/shops")
    public ApiResponse<List<ShopSearchResponse>> searchShops(
            @RequestParam(value = "keyword", defaultValue = "") String keyword) {
        return ApiResponse.<List<ShopSearchResponse>>builder()
                .result(searchQueryService.searchShops(keyword))
                .build();
    }

    @GetMapping("/followed-products")
    public ApiResponse<PageResponse<ProductSearchResponse>> getFollowedProducts(
            @RequestParam(value = "page", defaultValue = "1") int page,
            @RequestParam(value = "size", defaultValue = "8") int size) {
        return ApiResponse.<PageResponse<ProductSearchResponse>>builder()
                .result(searchQueryService.findFollowedProducts(page, size))
                .build();
    }

    @GetMapping("/debug-followed-ids")
    public ApiResponse<List<String>> getDebugFollowedIds() {
        try {
            var response = searchQueryService.getFollowedUserIds();
            return ApiResponse.<List<String>>builder().result(response).build();
        } catch (Exception e) {
            return ApiResponse.<List<String>>builder().message(e.getMessage()).build();
        }
    }

    @PostMapping("/reindex")
    public ApiResponse<ReindexResponse> reindex() {
        return ApiResponse.<ReindexResponse>builder()
                .result(searchReindexService.reindexAll())
                .message("Reindex completed")
                .build();
    }

    private ProductSearchCriteria toCriteria(MultiValueMap<String, String> params) {
        java.util.Map<String, java.util.List<String>> attributes = new java.util.LinkedHashMap<>();
        java.util.List<String> brands = splitValues(params.get("brand"));
        java.util.List<String> locations = splitValues(params.get("location"));

        for (java.util.Map.Entry<String, java.util.List<String>> entry : params.entrySet()) {
            String key = entry.getKey();
            if (isReservedKey(key)) {
                continue;
            }

            java.util.List<String> values = splitValues(entry.getValue());
            if (!values.isEmpty()) {
                attributes.put(key, values);
            }
        }

        return ProductSearchCriteria.builder()
                .keyword(firstValue(params.get("keyword")))
                .category(firstValue(params.get("category")))
                .minPrice(parseBigDecimal(firstValue(params.get("minPrice"))))
                .maxPrice(parseBigDecimal(firstValue(params.get("maxPrice"))))
                .rating(parseBigDecimal(firstValue(params.get("rating"))))
                .brands(brands)
                .locations(locations)
                .attributes(attributes)
                .page(parseInt(firstValue(params.get("page")), 0))
                .size(parseInt(firstValue(params.get("size")), 20))
                .build();
    }

    private boolean isReservedKey(String key) {
        return key == null
                || key.equals("keyword")
                || key.equals("category")
                || key.equals("minPrice")
                || key.equals("maxPrice")
                || key.equals("rating")
                || key.equals("brand")
                || key.equals("location")
                || key.equals("page")
                || key.equals("size");
    }

    private java.util.List<String> splitValues(java.util.List<String> values) {
        if (values == null || values.isEmpty()) {
            return java.util.List.of();
        }

        java.util.List<String> result = new java.util.ArrayList<>();
        for (String value : values) {
            if (value == null || value.isBlank()) {
                continue;
            }
            for (String token : value.split(",")) {
                if (!token.isBlank()) {
                    result.add(token.trim());
                }
            }
        }
        return result;
    }

    private String firstValue(java.util.List<String> values) {
        if (values == null || values.isEmpty()) {
            return null;
        }
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return null;
    }

    private java.math.BigDecimal parseBigDecimal(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return new java.math.BigDecimal(value.trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private int parseInt(String value, int defaultValue) {
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        try {
            return Integer.parseInt(value.trim());
        } catch (NumberFormatException ex) {
            return defaultValue;
        }
    }
}
