package com.xps.promotion.kafka.producer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.promotion.kafka.dto.PromotionSyncEvent;
import com.xps.promotion.entity.OutboxEvent;
import com.xps.promotion.repository.OutboxEventRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class PromotionOutboxEventProducer {
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final OutboxEventRepository outboxEventRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.kafka.topic.promotion-sync}")
    private String promotionSyncTopic;

    @Transactional
    public void publish(OutboxEvent event) {
        try {
            PromotionSyncEvent message = objectMapper.readValue(event.getPayload(), PromotionSyncEvent.class);
            kafkaTemplate.send(promotionSyncTopic, message.getPromotionItemId(), message);
            event.setSent(true);
            outboxEventRepository.save(event);
        } catch (JsonProcessingException exception) {
            event.setSent(true);
            outboxEventRepository.save(event);
        }
    }
}
