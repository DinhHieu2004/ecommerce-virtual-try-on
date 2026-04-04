package com.xps.review.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.xps.review.entity.Review;

public interface ReviewRepository extends JpaRepository<Review, String> {
    Optional<Review> findByProductIdAndUserId(String productId, String userId);

    Optional<Review> findByIdAndUserId(String id, String userId);

    List<Review> findAllByProductIdOrderByCreatedAtDesc(String productId);

    List<Review> findAllByUserIdOrderByCreatedAtDesc(String userId);
}
