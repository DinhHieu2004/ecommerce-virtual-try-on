package com.xps.product.repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.Product;
import com.xps.product.entity.ProductStatus;

@Repository
public interface ProductRepository extends JpaRepository<Product, String> {

    Page<Product> findAll(Pageable pageable);

    Page<Product> findByShopId(String shopId, Pageable pageable);

    @EntityGraph(attributePaths = {"brand", "category"})
    Optional<Product> findByProductId(String productId);

    boolean existsByCategory_CategoryId(String categoryId);

    List<Product> findByStatusAndCreatedAtBefore(ProductStatus status, OffsetDateTime createdAt);
}
