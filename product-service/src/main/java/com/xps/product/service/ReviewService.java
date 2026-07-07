package com.xps.product.service;

import java.util.List;
import java.util.Objects;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.product.dto.request.CreateReviewRequest;
import com.xps.product.dto.request.UpdateReviewRequest;
import com.xps.product.dto.response.PurchaseCheckResponse;
import com.xps.product.dto.response.ReviewResponse;
import com.xps.product.entity.Review;
import com.xps.product.exception.AppException;
import com.xps.product.exception.ErrorCode;
import com.xps.product.kafka.dto.ReviewCreatedEvent;
import com.xps.product.kafka.dto.ReviewDeletedEvent;
import com.xps.product.kafka.dto.ReviewUpdatedEvent;
import com.xps.product.mapper.ReviewMapper;
import com.xps.product.repository.ReviewRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ReviewService {

    ReviewRepository reviewRepository;
    ReviewMapper reviewMapper;
    OrderPurchaseVerifier orderPurchaseVerifier;
    ReviewerDisplayService reviewerDisplayService;
    ProductRatingService productRatingService;
    ApplicationEventPublisher applicationEventPublisher;

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void normalizeLegacyHiddenFlags() {
        reviewRepository.normalizeHiddenFlags();
    }

    @Transactional
    public ReviewResponse createReview(CreateReviewRequest request) {
        String userId = getCurrentUserId();
        var purchase = orderPurchaseVerifier.verifyPurchasedItem(userId, request.getOrderItemId());

        validatePurchaseMatch(request, purchase);

        var existingReview = reviewRepository.findByOrderItemIdAndUserId(request.getOrderItemId(), userId);
        if (existingReview.isPresent()) {
            return handleExistingReviewForCreate(existingReview.get(), request);
        }

        Review review = Review.builder()
                .orderItemId(request.getOrderItemId())
                .productId(request.getProductId())
                .shopId(request.getShopId())
                .userId(userId)
                .rating(request.getRating())
                .comment(normalizeComment(request.getComment()))
                .hidden(false)
                .build();

        try {
            Review savedReview = reviewRepository.saveAndFlush(review);
            ReviewCreatedEvent event = ReviewCreatedEvent.builder()
                    .reviewId(savedReview.getId())
                    .productId(savedReview.getProductId())
                    .shopId(savedReview.getShopId())
                    .userId(savedReview.getUserId())
                    .rating(savedReview.getRating())
                    .comment(savedReview.getComment())
                    .createdAt(savedReview.getCreatedAt())
                    .build();
            productRatingService.applyCreatedReview(event);
            applicationEventPublisher.publishEvent(event);
            return withCommenterName(reviewMapper.toResponse(savedReview));
        } catch (DataIntegrityViolationException exception) {
            Review duplicate = reviewRepository
                    .findByOrderItemIdAndUserId(request.getOrderItemId(), userId)
                    .orElseThrow(() -> exception);
            return handleExistingReviewForCreate(duplicate, request);
        }
    }

    @Transactional
    public ReviewResponse updateReview(String reviewId, UpdateReviewRequest request) {
        String userId = getCurrentUserId();
        Review review = reviewRepository
                .findByIdAndUserId(reviewId, userId)
                .orElseThrow(() -> resolveMissingOwnedReview(reviewId));

        validateShop(review, request.getShopId());

        Integer oldRating = review.getRating();
        String oldComment = review.getComment();
        String newComment = normalizeComment(request.getComment());

        if (oldRating.equals(request.getRating()) && Objects.equals(oldComment, newComment)) {
            return withCommenterName(reviewMapper.toResponse(review));
        }

        review.setRating(request.getRating());
        review.setComment(newComment);

        Review savedReview = reviewRepository.saveAndFlush(review);
        ReviewUpdatedEvent event = ReviewUpdatedEvent.builder()
                .reviewId(savedReview.getId())
                .productId(savedReview.getProductId())
                .shopId(savedReview.getShopId())
                .userId(savedReview.getUserId())
                .oldRating(oldRating)
                .newRating(savedReview.getRating())
                .oldComment(oldComment)
                .newComment(savedReview.getComment())
                .updatedAt(savedReview.getUpdatedAt())
                .build();
        productRatingService.applyUpdatedReview(event);
        applicationEventPublisher.publishEvent(event);

        return withCommenterName(reviewMapper.toResponse(savedReview));
    }

    @Transactional
    public void deleteReview(String reviewId) {
        String userId = getCurrentUserId();
        reviewRepository
                .findByIdAndUserId(reviewId, userId)
                .ifPresentOrElse(
                        review -> {
                            ReviewDeletedEvent deletedEvent = ReviewDeletedEvent.builder()
                                    .reviewId(review.getId())
                                    .productId(review.getProductId())
                                    .shopId(review.getShopId())
                                    .userId(review.getUserId())
                                    .rating(review.getRating())
                                    .comment(review.getComment())
                                    .deletedAt(java.time.Instant.now())
                                    .build();
                            reviewRepository.delete(review);
                            reviewRepository.flush();
                            productRatingService.applyDeletedReview(deletedEvent);
                            applicationEventPublisher.publishEvent(deletedEvent);
                        },
                        () -> {
                            if (reviewRepository.existsById(reviewId)) {
                                throw new AppException(ErrorCode.REVIEW_OWNERSHIP_MISMATCH);
                            }
                        });
    }

    @Transactional(readOnly = true)
    public ReviewResponse getReview(String reviewId) {
        return withCommenterName(reviewMapper.toResponse(reviewRepository
                .findByIdAndHiddenFalse(reviewId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_FOUND))));
    }

    @Transactional(readOnly = true)
    public ReviewResponse getMyReviewByOrderItemId(String orderItemId) {
        String userId = getCurrentUserId();
        return withCommenterName(reviewMapper.toResponse(reviewRepository
                .findByOrderItemIdAndUserId(orderItemId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_FOUND))));
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getReviewsByProduct(String productId) {
        return reviewRepository.findAllByProductIdAndHiddenFalseOrderByCreatedAtDesc(productId).stream()
                .map(reviewMapper::toResponse)
                .map(this::withCommenterName)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getReviewsByUser(String userId) {
        return reviewRepository.findAllByUserIdAndHiddenFalseOrderByCreatedAtDesc(userId).stream()
                .map(reviewMapper::toResponse)
                .map(this::withCommenterName)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getAdminReviews() {
        return reviewRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(reviewMapper::toResponse)
                .toList();
    }

    @Transactional
    public ReviewResponse hideReview(String reviewId, boolean hidden) {
        Review review =
                reviewRepository.findById(reviewId).orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_FOUND));
        review.setHidden(hidden);
        return reviewMapper.toResponse(reviewRepository.save(review));
    }

    @Transactional
    public void adminDeleteReview(String reviewId) {
        Review review =
                reviewRepository.findById(reviewId).orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_FOUND));
        ReviewDeletedEvent deletedEvent = ReviewDeletedEvent.builder()
                .reviewId(review.getId())
                .productId(review.getProductId())
                .shopId(review.getShopId())
                .userId(review.getUserId())
                .rating(review.getRating())
                .comment(review.getComment())
                .deletedAt(java.time.Instant.now())
                .build();
        reviewRepository.delete(review);
        reviewRepository.flush();
        productRatingService.applyDeletedReview(deletedEvent);
        applicationEventPublisher.publishEvent(deletedEvent);
    }

    private ReviewResponse handleExistingReviewForCreate(Review existingReview, CreateReviewRequest request) {
        String normalizedComment = normalizeComment(request.getComment());
        if (!existingReview.getProductId().equals(request.getProductId())) {
            throw new AppException(ErrorCode.PRODUCT_ID_MISMATCH);
        }
        validateShop(existingReview, request.getShopId());
        boolean samePayload = existingReview.getRating().equals(request.getRating())
                && Objects.equals(existingReview.getComment(), normalizedComment);

        if (samePayload) {
            return withCommenterName(reviewMapper.toResponse(existingReview));
        }

        throw new AppException(ErrorCode.REVIEW_ALREADY_EXISTS);
    }

    private AppException resolveMissingOwnedReview(String reviewId) {
        if (reviewRepository.existsById(reviewId)) {
            return new AppException(ErrorCode.REVIEW_OWNERSHIP_MISMATCH);
        }
        return new AppException(ErrorCode.REVIEW_NOT_FOUND);
    }

    private void validateShop(Review review, String shopId) {
        if (!review.getShopId().equals(shopId)) {
            throw new AppException(ErrorCode.SHOP_ID_MISMATCH);
        }
    }

    private void validatePurchaseMatch(CreateReviewRequest request, PurchaseCheckResponse purchase) {
        if (purchase == null || !purchase.isPurchased()) {
            throw new AppException(ErrorCode.ORDER_ITEM_NOT_PURCHASED);
        }

        if (!request.getProductId().equals(purchase.getProductId())) {
            throw new AppException(ErrorCode.PRODUCT_ID_MISMATCH);
        }

        if (!request.getShopId().equals(purchase.getShopId())) {
            throw new AppException(ErrorCode.SHOP_ID_MISMATCH);
        }
    }

    private String getCurrentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || authentication.getName() == null
                || authentication.getName().isBlank()) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        return authentication.getName();
    }

    private String normalizeComment(String comment) {
        if (comment == null) {
            return null;
        }

        String normalized = comment.trim();
        return normalized.isEmpty() ? null : normalized;
    }

    private ReviewResponse withCommenterName(ReviewResponse response) {
        if (response == null) {
            return null;
        }

        response.setCommenterName(reviewerDisplayService.resolveDisplayName(response.getUserId()));
        return response;
    }
}
