package com.xps.product.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.xps.product.entity.Review;

public interface ReviewRepository extends JpaRepository<Review, String> {
    Optional<Review> findByOrderItemIdAndUserId(String orderItemId, String userId);

    Optional<Review> findByIdAndUserId(String id, String userId);

    List<Review> findAllByProductIdOrderByCreatedAtDesc(String productId);

    List<Review> findAllByUserIdOrderByCreatedAtDesc(String userId);

    Optional<Review> findByIdAndHiddenFalse(String id);

    List<Review> findAllByHiddenFalseOrderByCreatedAtDesc();

    List<Review> findAllByOrderByCreatedAtDesc();

    List<Review> findAllByProductIdAndHiddenFalseOrderByCreatedAtDesc(String productId);

    List<Review> findAllByUserIdAndHiddenFalseOrderByCreatedAtDesc(String userId);

    @Modifying
    @Query("update Review r set r.hidden = false where r.hidden is null")
    int normalizeHiddenFlags();
}
