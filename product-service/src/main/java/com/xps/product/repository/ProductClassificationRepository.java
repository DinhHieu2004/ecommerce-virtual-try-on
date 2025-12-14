package com.xps.product.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.Entity.ProductClassification;

@Repository
public interface ProductClassificationRepository extends JpaRepository<ProductClassification, String> {}
