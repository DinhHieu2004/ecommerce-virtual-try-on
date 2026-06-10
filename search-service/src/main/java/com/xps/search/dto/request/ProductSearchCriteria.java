package com.xps.search.dto.request;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;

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
public class ProductSearchCriteria {
    String keyword;
    String category;
    BigDecimal minPrice;
    BigDecimal maxPrice;
    BigDecimal rating;
    List<String> brands;
    List<String> locations;
    Map<String, List<String>> attributes;
    Set<String> facetFields;
    int page;
    int size;
}
