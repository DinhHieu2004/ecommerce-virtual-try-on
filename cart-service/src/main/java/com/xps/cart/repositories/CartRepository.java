package com.xps.cart.repositories;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.xps.cart.entity.Cart;
import com.xps.cart.entity.CartStatus;

@Repository
public interface CartRepository extends JpaRepository<Cart, String> {
    Optional<Cart> findByUserIdAndStatus(String userId, CartStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select distinct c from Cart c left join fetch c.items where c.userId = :userId and c.status = :status")
    Optional<Cart> findByUserIdAndStatusForUpdate(@Param("userId") String userId, @Param("status") CartStatus status);

    Optional<Cart> findTopByUserIdOrderByCreatedAtDesc(String userId);
}
