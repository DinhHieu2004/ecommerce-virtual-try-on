package com.xps.product.kafka.producer;

import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.task.ShippingTask;

@Component
public class ProductShippingTaskProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String productShippingTopic;

    public ProductShippingTaskProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            @Value("${app.kafka.topic.product-shipping}") String productShippingTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.productShippingTopic = productShippingTopic;
    }

    public void publishShippingTask(ShippingTask task) {
        try {
            kafkaTemplate.send(productShippingTopic, task.getProductId(), task).get(10, TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Shipping task publish interrupted", exception);
        } catch (Exception exception) {
            throw new IllegalStateException("Shipping task publish failed", exception);
        }
    }
}
