package com.xps.product.repository;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.xps.product.Entity.Product;

public interface ProductRepository extends MongoRepository<Product, String> {}
