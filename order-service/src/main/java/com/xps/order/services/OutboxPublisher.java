package com.xps.order.services;

import jakarta.transaction.Transactional;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.event.dto.OrderEvent;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.repositories.OutboxEventRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
class OutboxPublisher {
    KafkaTemplate<String, Object> kafkaTemplate;
    OutboxEventRepository outboxRepository;
    ObjectMapper objectMapper;

    @Transactional
    public void publish(OutboxEvent event) {
        try {
            OrderEvent orderEvent = objectMapper.readValue(event.getPayload(), OrderEvent.class);

            kafkaTemplate.send("order-stock-topic", orderEvent.orderId(), orderEvent);

            event.setSent(true);
            outboxRepository.save(event);

        } catch (JsonProcessingException e) {
            event.setSent(true);
            outboxRepository.save(event);
        }
    }
}
