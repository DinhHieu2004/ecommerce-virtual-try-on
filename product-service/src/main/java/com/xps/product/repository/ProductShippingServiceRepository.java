package com.xps.product.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.ProductShippingService;

@Repository
public interface ProductShippingServiceRepository extends JpaRepository<ProductShippingService, String> {
    List<ProductShippingService> findByProduct_ProductId(String productId);

    void deleteByProduct_ProductId(String productId);
}
