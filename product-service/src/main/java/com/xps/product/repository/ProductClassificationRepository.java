package com.xps.product.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.ProductClassification;

@Repository
public interface ProductClassificationRepository extends JpaRepository<ProductClassification, String> {
    List<ProductClassification> findByProduct_ProductId(String productId);

    void deleteByProduct_ProductId(String productId);
}
