package com.xps.product.kafka.producer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.dto.ProductSearchEvent;

@Component
public class ProductSearchEventProducer {
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String productCreatedTopic;
    private final String productUpdatedTopic;
    private final String productDeletedTopic;

    public ProductSearchEventProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            @Value("${app.kafka.topic.product-created}") String productCreatedTopic,
            @Value("${app.kafka.topic.product-updated}") String productUpdatedTopic,
            @Value("${app.kafka.topic.product-deleted}") String productDeletedTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.productCreatedTopic = productCreatedTopic;
        this.productUpdatedTopic = productUpdatedTopic;
        this.productDeletedTopic = productDeletedTopic;
    }

    public void publishCreated(ProductSearchEvent event) {
        kafkaTemplate.send(productCreatedTopic, event.getProductId(), event);
    }

    public void publishUpdated(ProductSearchEvent event) {
        kafkaTemplate.send(productUpdatedTopic, event.getProductId(), event);
    }

    public void publishDeleted(ProductSearchEvent event) {
        kafkaTemplate.send(productDeletedTopic, event.getProductId(), event);
    }
}
