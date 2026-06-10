package com.xps.product.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.product.entity.ProductProgress;

public interface ProductProgressRepository extends JpaRepository<ProductProgress, String> {
    Optional<ProductProgress> findByProductId(String productId);

    boolean existsByProductId(String productId);

    void deleteByProductId(String productId);
}
