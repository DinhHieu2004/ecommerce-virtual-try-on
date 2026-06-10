package com.xps.vendor.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.vendor.entity.Shop;

@Repository
public interface ShopRepository extends JpaRepository<Shop, String> {
    Optional<Shop> findByOwnerId(String ownerId);

    boolean existsByOwnerId(String ownerId);
}
