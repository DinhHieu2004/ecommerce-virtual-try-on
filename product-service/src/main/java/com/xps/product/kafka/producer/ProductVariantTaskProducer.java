package com.xps.product.kafka.producer;

import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.task.VariantTask;

@Component
public class ProductVariantTaskProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String productVariantsTopic;

    public ProductVariantTaskProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            @Value("${app.kafka.topic.product-variants}") String productVariantsTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.productVariantsTopic = productVariantsTopic;
    }

    public void publishVariantTask(VariantTask task) {
        try {
            kafkaTemplate.send(productVariantsTopic, task.getProductId(), task).get(10, TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Variant task publish interrupted", exception);
        } catch (Exception exception) {
            throw new IllegalStateException("Variant task publish failed", exception);
        }
    }
}
