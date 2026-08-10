package com.xps.product.repository;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.xps.product.entity.ProductProgress;

public interface ProductProgressRepository extends JpaRepository<ProductProgress, String> {
    Optional<ProductProgress> findByProductId(String productId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT progress FROM ProductProgress progress WHERE progress.productId = :productId")
    Optional<ProductProgress> findByProductIdForUpdate(@Param("productId") String productId);

    boolean existsByProductId(String productId);

    void deleteByProductId(String productId);
}
