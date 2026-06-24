package com.xps.product.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.ShippingProvider;

@Repository
public interface ShippingProviderRepository extends JpaRepository<ShippingProvider, String> {}
