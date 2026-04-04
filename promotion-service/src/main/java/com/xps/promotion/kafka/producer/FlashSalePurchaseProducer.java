package com.xps.promotion.kafka.producer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.promotion.dto.message.FlashSalePurchaseMessage;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component

public class FlashSalePurchaseProducer {
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String flashSalePurchaseTopic;

    public FlashSalePurchaseProducer(KafkaTemplate<String, Object> kafkaTemplate,  @Value("${app.kafka.topic.flash-sale-purchase}") String flashSalePurchaseTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.flashSalePurchaseTopic = flashSalePurchaseTopic;
    }

    public void send(FlashSalePurchaseMessage message) {
        kafkaTemplate.send(flashSalePurchaseTopic, message.getPurchaseId(), message);
    }
}
