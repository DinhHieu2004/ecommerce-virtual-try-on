package com.xps.product.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.Entity.ProductImage;

@Repository
public interface ProductImageRepository extends JpaRepository<ProductImage, String> {}
