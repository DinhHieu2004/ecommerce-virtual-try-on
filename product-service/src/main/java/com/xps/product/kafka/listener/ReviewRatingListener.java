package com.xps.product.kafka.listener;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.dto.ReviewCreatedEvent;
import com.xps.product.kafka.dto.ReviewDeletedEvent;
import com.xps.product.kafka.dto.ReviewUpdatedEvent;
import com.xps.product.service.ProductRatingService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ReviewRatingListener {

    ProductRatingService productRatingService;

    @KafkaListener(topics = "${app.kafka.review-created-topic}", groupId = "product-review-rating-group")
    public void handleReviewCreated(ReviewCreatedEvent event) {
        productRatingService.applyCreatedReview(event);
    }

    @KafkaListener(topics = "${app.kafka.review-updated-topic}", groupId = "product-review-rating-group")
    public void handleReviewUpdated(ReviewUpdatedEvent event) {
        productRatingService.applyUpdatedReview(event);
    }

    @KafkaListener(topics = "${app.kafka.review-deleted-topic}", groupId = "product-review-rating-group")
    public void handleReviewDeleted(ReviewDeletedEvent event) {
        productRatingService.applyDeletedReview(event);
    }
}
