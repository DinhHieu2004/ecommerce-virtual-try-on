package com.xps.marketing.kafka.producer;

import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.marketing.entity.OutboxEvent;
import com.xps.marketing.kafka.dto.PromotionSyncEvent;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class PromotionOutboxEventProducer {
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final ObjectMapper objectMapper;

    @Value("${app.kafka.topic.promotion-sync}")
    private String promotionSyncTopic;

    public void publish(OutboxEvent event) {
        try {
            PromotionSyncEvent message = objectMapper.readValue(event.getPayload(), PromotionSyncEvent.class);
            kafkaTemplate
                    .send(promotionSyncTopic, message.getPromotionItemId(), message)
                    .get(10, TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Promotion outbox publish interrupted", exception);
        } catch (Exception exception) {
            throw new IllegalStateException("Promotion outbox publish failed", exception);
        }
    }
}
