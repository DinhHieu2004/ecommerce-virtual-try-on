package com.xps.product.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.Entity.Category;

@Repository
public interface CategoryRepository extends MongoRepository<Category, String> {}
