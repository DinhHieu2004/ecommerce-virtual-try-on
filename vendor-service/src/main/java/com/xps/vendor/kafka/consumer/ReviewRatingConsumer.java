package com.xps.vendor.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.vendor.kafka.dto.ReviewCreatedEvent;
import com.xps.vendor.kafka.dto.ReviewDeletedEvent;
import com.xps.vendor.kafka.dto.ReviewUpdatedEvent;
import com.xps.vendor.service.ShopRatingService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ReviewRatingConsumer {

    ObjectMapper objectMapper;
    ShopRatingService shopRatingService;

    @KafkaListener(topics = "${app.kafka.review-created-topic}", groupId = "${spring.kafka.consumer.group-id}")
    public void handleReviewCreated(String payload) {
        try {
            ReviewCreatedEvent event = objectMapper.readValue(payload, ReviewCreatedEvent.class);
            shopRatingService.applyCreatedReview(
                    "CREATED:" + event.reviewId() + ":" + event.createdAt(), event.shopId(), event.rating());
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to process review-created event", ex);
        }
    }

    @KafkaListener(topics = "${app.kafka.review-updated-topic}", groupId = "${spring.kafka.consumer.group-id}")
    public void handleReviewUpdated(String payload) {
        try {
            ReviewUpdatedEvent event = objectMapper.readValue(payload, ReviewUpdatedEvent.class);
            shopRatingService.applyUpdatedReview(
                    "UPDATED:" + event.reviewId() + ":" + event.updatedAt(),
                    event.shopId(),
                    event.oldRating(),
                    event.newRating());
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to process review-updated event", ex);
        }
    }

    @KafkaListener(topics = "${app.kafka.review-deleted-topic}", groupId = "${spring.kafka.consumer.group-id}")
    public void handleReviewDeleted(String payload) {
        try {
            ReviewDeletedEvent event = objectMapper.readValue(payload, ReviewDeletedEvent.class);
            shopRatingService.applyDeletedReview(
                    "DELETED:" + event.reviewId() + ":" + event.deletedAt(), event.shopId(), event.rating());
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to process review-deleted event", ex);
        }
    }
}
