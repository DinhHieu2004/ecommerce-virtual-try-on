package com.xps.vendor.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.vendor.entity.Shop;
import com.xps.vendor.entity.ShopStatus;

@Repository
public interface ShopRepository extends JpaRepository<Shop, String> {
    Optional<Shop> findByOwnerId(String ownerId);

    List<Shop> findByOwnerIdIn(List<String> ownerIds);

    boolean existsByOwnerId(String ownerId);

    java.util.List<Shop> findByStatusOrderByRatingAverageDescCreatedAtDesc(ShopStatus status, Pageable pageable);
}
