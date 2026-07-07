package com.xps.product.controller;

import static org.springframework.http.HttpStatus.CREATED;
import static org.springframework.http.HttpStatus.NO_CONTENT;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.CreateReviewRequest;
import com.xps.product.dto.request.UpdateReviewRequest;
import com.xps.product.dto.response.ReviewResponse;
import com.xps.product.service.ReviewService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/reviews")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ReviewController {

    ReviewService reviewService;

    @PostMapping
    @ResponseStatus(CREATED)
    ApiResponse<ReviewResponse> createReview(@RequestBody @Valid CreateReviewRequest request) {
        return ApiResponse.<ReviewResponse>builder()
                .result(reviewService.createReview(request))
                .build();
    }

    @PutMapping("/{reviewId}")
    ApiResponse<ReviewResponse> updateReview(
            @PathVariable String reviewId, @RequestBody @Valid UpdateReviewRequest request) {
        return ApiResponse.<ReviewResponse>builder()
                .result(reviewService.updateReview(reviewId, request))
                .build();
    }

    @DeleteMapping("/{reviewId}")
    @ResponseStatus(NO_CONTENT)
    ApiResponse<Void> deleteReview(@PathVariable String reviewId) {
        reviewService.deleteReview(reviewId);
        return ApiResponse.<Void>builder().build();
    }

    @GetMapping("/{reviewId}")
    ApiResponse<ReviewResponse> getReview(@PathVariable String reviewId) {
        return ApiResponse.<ReviewResponse>builder()
                .result(reviewService.getReview(reviewId))
                .build();
    }

    @GetMapping("/order-items/{orderItemId}")
    ApiResponse<ReviewResponse> getMyReviewByOrderItemId(@PathVariable String orderItemId) {
        return ApiResponse.<ReviewResponse>builder()
                .result(reviewService.getMyReviewByOrderItemId(orderItemId))
                .build();
    }

    @GetMapping("/products/{productId}")
    ApiResponse<List<ReviewResponse>> getProductReviews(@PathVariable String productId) {
        return ApiResponse.<List<ReviewResponse>>builder()
                .result(reviewService.getReviewsByProduct(productId))
                .build();
    }

    @GetMapping("/users/{userId}")
    ApiResponse<List<ReviewResponse>> getUserReviews(@PathVariable String userId) {
        return ApiResponse.<List<ReviewResponse>>builder()
                .result(reviewService.getReviewsByUser(userId))
                .build();
    }
}
