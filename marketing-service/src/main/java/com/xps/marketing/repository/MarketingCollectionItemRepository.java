package com.xps.marketing.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.marketing.entity.MarketingCollectionItem;

public interface MarketingCollectionItemRepository extends JpaRepository<MarketingCollectionItem, String> {
    Optional<MarketingCollectionItem> findByCollectionCollectionIdAndProductId(String collectionId, String productId);
}
