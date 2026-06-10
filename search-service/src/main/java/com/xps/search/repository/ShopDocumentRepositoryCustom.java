package com.xps.search.repository;

import java.util.List;

import com.xps.search.dto.document.ShopDocument;

public interface ShopDocumentRepositoryCustom {
    List<ShopDocument> searchByKeyword(String keyword);
}
