package com.xps.product.kafka.producer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.xps.product.kafka.dto.ReviewCreatedEvent;
import com.xps.product.kafka.dto.ReviewDeletedEvent;
import com.xps.product.kafka.dto.ReviewUpdatedEvent;

@Component
public class ReviewEventProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String createdTopic;
    private final String updatedTopic;
    private final String deletedTopic;

    public ReviewEventProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            @Value("${app.kafka.review-created-topic}") String createdTopic,
            @Value("${app.kafka.review-updated-topic}") String updatedTopic,
            @Value("${app.kafka.review-deleted-topic}") String deletedTopic) {

        this.kafkaTemplate = kafkaTemplate;
        this.createdTopic = createdTopic;
        this.updatedTopic = updatedTopic;
        this.deletedTopic = deletedTopic;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(ReviewCreatedEvent event) {
        kafkaTemplate.send(createdTopic, event.productId(), event);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(ReviewUpdatedEvent event) {
        kafkaTemplate.send(updatedTopic, event.productId(), event);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(ReviewDeletedEvent event) {
        kafkaTemplate.send(deletedTopic, event.productId(), event);
    }
}
