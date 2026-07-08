package com.xps.marketing.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.marketing.entity.CollectionOwnerType;
import com.xps.marketing.entity.CollectionPlacement;
import com.xps.marketing.entity.CollectionStatus;
import com.xps.marketing.entity.MarketingCollection;

public interface MarketingCollectionRepository extends JpaRepository<MarketingCollection, String> {
    @Query(
            "select distinct c from MarketingCollection c left join fetch c.items order by c.sortOrder asc, c.createdAt desc")
    List<MarketingCollection> findAllWithItems();

    @Query("select distinct c from MarketingCollection c left join fetch c.items where c.collectionId = :collectionId")
    java.util.Optional<MarketingCollection> findWithItemsById(@Param("collectionId") String collectionId);

    @Query("select distinct c from MarketingCollection c left join fetch c.items "
            + "where c.status = :status and c.placement = :placement "
            + "order by c.sortOrder asc, c.createdAt desc")
    List<MarketingCollection> findActiveByPlacement(
            @Param("placement") CollectionPlacement placement, @Param("status") CollectionStatus status);

    @Query("select distinct c from MarketingCollection c left join fetch c.items "
            + "where c.ownerType = :ownerType and c.ownerId = :ownerId "
            + "order by c.sortOrder asc, c.createdAt desc")
    List<MarketingCollection> findByOwner(
            @Param("ownerType") CollectionOwnerType ownerType, @Param("ownerId") String ownerId);

    @Query("select distinct c from MarketingCollection c left join fetch c.items "
            + "where c.ownerType = :ownerType and c.ownerId = :ownerId and c.status = :status "
            + "order by c.sortOrder asc, c.createdAt desc")
    List<MarketingCollection> findByOwnerAndStatus(
            @Param("ownerType") CollectionOwnerType ownerType,
            @Param("ownerId") String ownerId,
            @Param("status") CollectionStatus status);
}
