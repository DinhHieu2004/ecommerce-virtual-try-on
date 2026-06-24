package com.xps.product.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.VariantOption;

@Repository
public interface VariantOptionRepository extends JpaRepository<VariantOption, String> {
    void deleteByVariant_Product_ProductId(String productId);
}
