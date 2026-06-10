package com.xps.product.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.ProductShipping;

@Repository
public interface ProductShippingRepository extends JpaRepository<ProductShipping, String> {
    Optional<ProductShipping> findByProduct_ProductId(String productId);

    void deleteByProduct_ProductId(String productId);
}
