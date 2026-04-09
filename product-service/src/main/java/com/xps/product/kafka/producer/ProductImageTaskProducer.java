package com.xps.product.kafka.producer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.task.ImageTask;

@Component
public class ProductImageTaskProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String productImagesTopic;

    public ProductImageTaskProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            @Value("${app.kafka.topic.product-images}") String productImagesTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.productImagesTopic = productImagesTopic;
    }

    public void publishImageTask(ImageTask task) {
        kafkaTemplate.send(productImagesTopic, task);
    }
}
