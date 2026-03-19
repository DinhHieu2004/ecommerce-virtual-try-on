package com.xps.product.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.product.entity.ProcessedEvent;

@Repository
public interface ProcessedEventRepository extends JpaRepository<ProcessedEvent, String> {

    boolean existsByOrderIdAndVariantId(String orderId, String variantId);

    boolean existsByOrderId(String orderId);
}
