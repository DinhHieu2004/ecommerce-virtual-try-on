package com.xps.product.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.Entity.ProductShipping;

import java.util.Optional;

@Repository
public interface ProductShippingRepository extends JpaRepository<ProductShipping, String> {
    Optional<ProductShipping> findByProduct_ProductId(String productId);

}
