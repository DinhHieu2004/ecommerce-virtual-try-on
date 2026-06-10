package com.xps.search.repository;

import org.springframework.data.elasticsearch.repository.ElasticsearchRepository;
import org.springframework.stereotype.Repository;

import com.xps.search.dto.document.ShopDocument;

@Repository
public interface ShopDocumentRepository
        extends ElasticsearchRepository<ShopDocument, String>, ShopDocumentRepositoryCustom {}
