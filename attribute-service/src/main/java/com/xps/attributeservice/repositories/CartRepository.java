package com.xps.attributeservice.repositories;

import com.xps.attributeservice.entity.Cart;
import com.xps.attributeservice.entity.CartStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CartRepository extends JpaRepository<Cart, String> {
    Optional<Cart> findByUserIdAndStatus(String userId, CartStatus status);

    Optional<Cart> findTopByUserIdOrderByCreatedAtDesc(String userId);
}
