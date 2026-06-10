package com.xps.search.dto.response;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductSearchResult {
    List<ProductSearchResponse> products;
    Map<String, List<String>> filters;
    BigDecimal minPrice;
    BigDecimal maxPrice;
    BigDecimal minRating;
    BigDecimal maxRating;
}
