package com.xps.cart.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.cart.entity.Cart;
import com.xps.cart.entity.CartStatus;

@Repository
public interface CartRepository extends JpaRepository<Cart, String> {
    Optional<Cart> findByUserIdAndStatus(String userId, CartStatus status);

    Optional<Cart> findTopByUserIdOrderByCreatedAtDesc(String userId);
}
