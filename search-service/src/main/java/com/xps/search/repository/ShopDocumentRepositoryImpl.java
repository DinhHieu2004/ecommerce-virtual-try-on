package com.xps.search.repository;

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.elasticsearch.client.elc.NativeQuery;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.SearchHit;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.stereotype.Component;

import com.xps.search.dto.document.ShopDocument;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class ShopDocumentRepositoryImpl implements ShopDocumentRepositoryCustom {
    private final ElasticsearchOperations operations;

    @Override
    public List<ShopDocument> searchByKeyword(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return List.of();
        }

        NativeQuery query = NativeQuery.builder()
                .withQuery(q -> q.multiMatch(
                        mm -> mm.query(keyword).fields("shopName^3", "categories", "keywords", "topProducts")))
                .withPageable(PageRequest.of(0, 20))
                .build();

        SearchHits<ShopDocument> hits = operations.search(query, ShopDocument.class);
        return hits.getSearchHits().stream().map(SearchHit::getContent).toList();
    }
}
