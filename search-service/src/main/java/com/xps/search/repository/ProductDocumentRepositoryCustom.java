package com.xps.search.repository;

import java.util.List;

import org.springframework.data.elasticsearch.core.SearchHits;

import com.xps.search.dto.document.ProductDocument;
import com.xps.search.dto.request.ProductSearchCriteria;

public interface ProductDocumentRepositoryCustom {
    List<ProductDocument> searchByKeyword(String keyword);

    SearchHits<ProductDocument> searchByCriteria(ProductSearchCriteria criteria);

    SearchHits<ProductDocument> searchByOwnerIdsOrShopIds(
            List<String> ownerIds, List<String> shopIds, int page, int size);
}
