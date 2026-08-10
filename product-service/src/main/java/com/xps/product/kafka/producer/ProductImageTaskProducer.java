package com.xps.product.kafka.producer;

import java.util.concurrent.TimeUnit;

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
        sendAndAwait(task);
    }

    private void sendAndAwait(ImageTask task) {
        try {
            kafkaTemplate.send(productImagesTopic, task.getProductId(), task).get(10, TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Image task publish interrupted", exception);
        } catch (Exception exception) {
            throw new IllegalStateException("Image task publish failed", exception);
        }
    }
}
