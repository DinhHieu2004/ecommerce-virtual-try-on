package com.xps.review.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.xps.review.dto.ApiResponse;
import com.xps.review.dto.response.ReviewResponse;
import com.xps.review.service.ReviewService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/admin/reviews")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@PreAuthorize("hasRole('ADMIN')")
public class AdminReviewController {
    ReviewService reviewService;

    @GetMapping
    ApiResponse<List<ReviewResponse>> getReviews() {
        return ApiResponse.<List<ReviewResponse>>builder()
                .result(reviewService.getAdminReviews())
                .build();
    }

    @PatchMapping("/{id}/hide")
    ApiResponse<ReviewResponse> hideReview(@PathVariable String id, @RequestParam(defaultValue = "true") boolean hidden) {
        return ApiResponse.<ReviewResponse>builder()
                .result(reviewService.hideReview(id, hidden))
                .build();
    }

    @DeleteMapping("/{id}")
    ApiResponse<Void> deleteReview(@PathVariable String id) {
        reviewService.adminDeleteReview(id);
        return ApiResponse.<Void>builder().build();
    }
}
