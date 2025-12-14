package com.xps.product.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.product.Entity.ProductProgress;

import java.util.Optional;

public interface ProductProgressRepository extends JpaRepository<ProductProgress, String> {
    Optional<ProductProgress> findByProductId(String productId);
    boolean existsByProductId(String productId);
}
