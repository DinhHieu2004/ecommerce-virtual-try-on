package com.xps.order.repositories;

import java.math.BigDecimal;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.xps.order.entity.ProductPriceMirror;

@Repository
public interface ProductPriceMirrorRepository extends JpaRepository<ProductPriceMirror, String> {

    @Query("SELECT p.price FROM ProductPriceMirror p WHERE p.variantId = :variantId")
    BigDecimal findPriceByVariantId(@Param("variantId") String variantId);
}
