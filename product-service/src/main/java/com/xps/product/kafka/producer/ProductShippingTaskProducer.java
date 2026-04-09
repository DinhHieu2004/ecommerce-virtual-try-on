package com.xps.product.kafka.producer;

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
        kafkaTemplate.send(productShippingTopic, task);
    }
}
