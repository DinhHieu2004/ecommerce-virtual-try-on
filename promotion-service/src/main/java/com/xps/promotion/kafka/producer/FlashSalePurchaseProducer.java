package com.xps.promotion.kafka.producer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.promotion.kafka.dto.FlashSalePurchaseEvent;

@Component
public class FlashSalePurchaseProducer {
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String flashSalePurchaseTopic;

    public FlashSalePurchaseProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            @Value("${app.kafka.topic.flash-sale-purchase}") String flashSalePurchaseTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.flashSalePurchaseTopic = flashSalePurchaseTopic;
    }

    public void send(FlashSalePurchaseEvent message) {
        kafkaTemplate.send(flashSalePurchaseTopic, message.getPurchaseId(), message);
    }
}
