package com.xps.product.mapper;

import org.springframework.stereotype.Component;

import com.xps.product.dto.response.ReviewResponse;
import com.xps.product.entity.Review;

@Component
public class ReviewMapper {

    public ReviewResponse toResponse(Review review) {
        return ReviewResponse.builder()
                .id(review.getId())
                .orderItemId(review.getOrderItemId())
                .productId(review.getProductId())
                .shopId(review.getShopId())
                .userId(review.getUserId())
                .rating(review.getRating())
                .comment(review.getComment())
                .hidden(Boolean.TRUE.equals(review.getHidden()))
                .createdAt(review.getCreatedAt())
                .updatedAt(review.getUpdatedAt())
                .build();
    }
}
