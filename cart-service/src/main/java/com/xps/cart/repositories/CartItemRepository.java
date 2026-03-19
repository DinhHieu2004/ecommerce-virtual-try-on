package com.xps.cart.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.xps.cart.entity.CartItem;

@Repository
public interface CartItemRepository extends JpaRepository<CartItem, String> {}
