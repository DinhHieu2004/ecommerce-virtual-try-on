package com.xps.vendor.repository;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.xps.vendor.entity.Shop;
import com.xps.vendor.entity.ShopStatus;

@Repository
public interface ShopRepository extends JpaRepository<Shop, String> {
    Optional<Shop> findByOwnerId(String ownerId);

    List<Shop> findByOwnerIdIn(List<String> ownerIds);

    boolean existsByOwnerId(String ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Shop s where s.shopId = :shopId")
    Optional<Shop> findByIdForUpdate(@Param("shopId") String shopId);

    java.util.List<Shop> findByStatusOrderByRatingAverageDescCreatedAtDesc(ShopStatus status, Pageable pageable);
}
