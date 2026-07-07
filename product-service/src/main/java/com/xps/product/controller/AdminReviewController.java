package com.xps.product.controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.response.ReviewResponse;
import com.xps.product.service.ReviewService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/admin/reviews")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminReviewController {
    ReviewService reviewService;

    @GetMapping
    @PreAuthorize("hasAuthority('REVIEW_VIEW')")
    ApiResponse<List<ReviewResponse>> getReviews() {
        return ApiResponse.<List<ReviewResponse>>builder()
                .result(reviewService.getAdminReviews())
                .build();
    }

    @PatchMapping("/{id}/hide")
    @PreAuthorize("hasAuthority('REVIEW_MODERATE')")
    ApiResponse<ReviewResponse> hideReview(
            @PathVariable String id, @RequestParam(defaultValue = "true") boolean hidden) {
        return ApiResponse.<ReviewResponse>builder()
                .result(reviewService.hideReview(id, hidden))
                .build();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('REVIEW_DELETE')")
    ApiResponse<Void> deleteReview(@PathVariable String id) {
        reviewService.adminDeleteReview(id);
        return ApiResponse.<Void>builder().build();
    }
}
