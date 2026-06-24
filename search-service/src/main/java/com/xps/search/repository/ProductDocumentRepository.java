package com.xps.search.repository;

import java.util.List;

import org.springframework.data.elasticsearch.repository.ElasticsearchRepository;
import org.springframework.stereotype.Repository;

import com.xps.search.dto.document.ProductDocument;

@Repository
public interface ProductDocumentRepository
        extends ElasticsearchRepository<ProductDocument, String>, ProductDocumentRepositoryCustom {
    List<ProductDocument> findByShopId(String shopId);

    List<ProductDocument> findByOwnerIdIn(List<String> ownerIds);
}
