package com.xps.search.repository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.elasticsearch.client.elc.NativeQuery;
import org.springframework.data.elasticsearch.client.elc.NativeQueryBuilder;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.SearchHit;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.stereotype.Component;

import com.xps.search.dto.document.ProductDocument;
import com.xps.search.dto.request.ProductSearchCriteria;

import co.elastic.clients.elasticsearch._types.FieldValue;
import co.elastic.clients.elasticsearch._types.aggregations.Aggregation;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class ProductDocumentRepositoryImpl implements ProductDocumentRepositoryCustom {
    private static final int DEFAULT_PAGE_SIZE = 20;

    private final ElasticsearchOperations operations;

    @Override
    public List<ProductDocument> searchByKeyword(String keyword) {
        return searchByCriteria(ProductSearchCriteria.builder()
                        .keyword(keyword)
                        .page(0)
                        .size(DEFAULT_PAGE_SIZE)
                        .build())
                .getSearchHits()
                .stream()
                .map(SearchHit::getContent)
                .toList();
    }

    @Override
    public SearchHits<ProductDocument> searchByCriteria(ProductSearchCriteria criteria) {
        NativeQueryBuilder builder = NativeQuery.builder()
                .withPageable(PageRequest.of(
                        Math.max(criteria == null ? 0 : criteria.getPage(), 0),
                        Math.max(criteria == null ? DEFAULT_PAGE_SIZE : criteria.getSize(), 1)));

        builder.withQuery(q -> q.bool(b -> {
            List<co.elastic.clients.elasticsearch._types.query_dsl.Query> must = new ArrayList<>();
            List<co.elastic.clients.elasticsearch._types.query_dsl.Query> filter = new ArrayList<>();

            String keyword = criteria == null ? null : criteria.getKeyword();
            if (keyword != null && !keyword.isBlank()) {
                must.add(co.elastic.clients.elasticsearch._types.query_dsl.Query.of(query -> query.multiMatch(mm ->
                        mm.query(keyword).fields("name^4", "description^2", "category^2", "brand^2", "location"))));
            } else {
                must.add(co.elastic.clients.elasticsearch._types.query_dsl.Query.of(
                        query -> query.matchAll(matchAll -> matchAll)));
            }

            addTermFilters(filter, "category", criteria == null ? null : criteria.getCategory());
            addTermFilters(filter, "brand", criteria == null ? null : criteria.getBrands());
            addTermFilters(filter, "location", criteria == null ? null : criteria.getLocations());

            if (criteria != null && criteria.getMinPrice() != null) {
                filter.add(rangeQuery("priceFrom", criteria.getMinPrice(), true, false));
            }
            if (criteria != null && criteria.getMaxPrice() != null) {
                filter.add(rangeQuery("priceFrom", criteria.getMaxPrice(), false, true));
            }
            if (criteria != null && criteria.getRating() != null) {
                filter.add(rangeQuery("ratingAverage", criteria.getRating(), true, false));
            }

            if (criteria != null && criteria.getAttributes() != null) {
                for (Map.Entry<String, List<String>> entry :
                        criteria.getAttributes().entrySet()) {
                    addAttributeFilter(filter, entry.getKey(), entry.getValue());
                }
            }

            return b.must(must).filter(filter);
        }));

        addAggregations(builder, criteria);
        return operations.search(builder.build(), ProductDocument.class);
    }

    @Override
    public SearchHits<ProductDocument> searchByOwnerIdsOrShopIds(
            List<String> ownerIds, List<String> shopIds, int page, int size) {
        List<String> cleanedOwnerIds = ownerIds == null
                ? List.of()
                : ownerIds.stream()
                        .filter(ownerId -> ownerId != null && !ownerId.isBlank())
                        .toList();
        List<String> cleanedShopIds = shopIds == null
                ? List.of()
                : shopIds.stream()
                        .filter(shopId -> shopId != null && !shopId.isBlank())
                        .toList();

        if (cleanedOwnerIds.isEmpty() && cleanedShopIds.isEmpty()) {
            NativeQuery query = NativeQuery.builder()
                    .withPageable(PageRequest.of(Math.max(page, 0), Math.max(size, 1)))
                    .withQuery(q -> q.matchNone(matchNone -> matchNone))
                    .build();
            return operations.search(query, ProductDocument.class);
        }

        NativeQuery query = NativeQuery.builder()
                .withPageable(PageRequest.of(Math.max(page, 0), Math.max(size, 1)))
                .withQuery(q -> q.bool(bool -> {
                    if (!cleanedOwnerIds.isEmpty()) {
                        bool.should(should -> should.terms(terms -> terms.field("ownerId")
                                .terms(termsValue -> termsValue.value(cleanedOwnerIds.stream()
                                        .map(FieldValue::of)
                                        .toList()))));
                    }
                    if (!cleanedShopIds.isEmpty()) {
                        bool.should(should -> should.terms(terms -> terms.field("shopId")
                                .terms(termsValue -> termsValue.value(cleanedShopIds.stream()
                                        .map(FieldValue::of)
                                        .toList()))));
                    }
                    return bool.minimumShouldMatch("1");
                }))
                .build();

        return operations.search(query, ProductDocument.class);
    }

    private void addAggregations(NativeQueryBuilder builder, ProductSearchCriteria criteria) {
        builder.withAggregation(
                "brand",
                Aggregation.of(agg -> agg.terms(terms -> terms.field("brand").size(20))));
        builder.withAggregation(
                "location",
                Aggregation.of(agg -> agg.terms(terms -> terms.field("location").size(20))));
        builder.withAggregation("priceStats", Aggregation.of(agg -> agg.stats(stats -> stats.field("priceFrom"))));
        builder.withAggregation("ratingStats", Aggregation.of(agg -> agg.stats(stats -> stats.field("ratingAverage"))));

        Set<String> facetFields = new LinkedHashSet<>();
        if (criteria != null && criteria.getFacetFields() != null) {
            facetFields.addAll(criteria.getFacetFields());
        }
        for (String field : facetFields) {
            if (field == null || field.isBlank()) {
                continue;
            }
            builder.withAggregation(
                    field,
                    Aggregation.of(agg -> agg.terms(terms ->
                            terms.field("attributes." + field + ".keyword").size(20))));
        }
    }

    private void addTermFilters(
            List<co.elastic.clients.elasticsearch._types.query_dsl.Query> filters, String field, String value) {
        if (field == null || field.isBlank() || value == null || value.isBlank()) {
            return;
        }
        filters.add(termQuery(field, value));
    }

    private void addTermFilters(
            List<co.elastic.clients.elasticsearch._types.query_dsl.Query> filters, String field, List<String> values) {
        if (field == null || field.isBlank() || values == null || values.isEmpty()) {
            return;
        }
        List<String> cleaned = values.stream()
                .filter(value -> value != null && !value.isBlank())
                .toList();
        if (cleaned.isEmpty()) {
            return;
        }
        if (cleaned.size() == 1) {
            filters.add(termQuery(field, cleaned.get(0)));
            return;
        }
        filters.add(co.elastic.clients.elasticsearch._types.query_dsl.Query.of(
                query -> query.terms(terms -> terms.field(field)
                        .terms(termsValue -> termsValue.value(
                                cleaned.stream().map(FieldValue::of).toList())))));
    }

    private void addAttributeFilter(
            List<co.elastic.clients.elasticsearch._types.query_dsl.Query> filters, String key, List<String> values) {
        if (key == null || key.isBlank() || values == null || values.isEmpty()) {
            return;
        }

        String field = "attributes." + key + ".keyword";
        List<String> cleaned = values.stream()
                .filter(value -> value != null && !value.isBlank())
                .toList();
        if (cleaned.isEmpty()) {
            return;
        }
        if (cleaned.size() == 1) {
            filters.add(termQuery(field, cleaned.get(0)));
            return;
        }
        filters.add(co.elastic.clients.elasticsearch._types.query_dsl.Query.of(
                query -> query.terms(terms -> terms.field(field)
                        .terms(termsValue -> termsValue.value(
                                cleaned.stream().map(FieldValue::of).toList())))));
    }

    private co.elastic.clients.elasticsearch._types.query_dsl.Query termQuery(String field, String value) {
        return co.elastic.clients.elasticsearch._types.query_dsl.Query.of(
                query -> query.term(term -> term.field(field).value(FieldValue.of(value))));
    }

    private co.elastic.clients.elasticsearch._types.query_dsl.Query rangeQuery(
            String field, BigDecimal value, boolean gte, boolean lte) {
        return co.elastic.clients.elasticsearch._types.query_dsl.Query.of(query -> query.range(range -> {
            range.field(field);
            if (gte) {
                range.gte(co.elastic.clients.json.JsonData.of(value));
            }
            if (lte) {
                range.lte(co.elastic.clients.json.JsonData.of(value));
            }
            return range;
        }));
    }
}
