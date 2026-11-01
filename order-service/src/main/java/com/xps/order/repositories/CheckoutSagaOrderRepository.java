package com.xps.order.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.order.entity.CheckoutSagaOrder;

public interface CheckoutSagaOrderRepository extends JpaRepository<CheckoutSagaOrder, String> {
    List<CheckoutSagaOrder> findAllBySagaId(String sagaId);

    Optional<CheckoutSagaOrder> findByOrderId(String orderId);
}
