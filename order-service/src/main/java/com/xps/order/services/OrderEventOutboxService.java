package com.xps.order.services;

import java.time.Instant;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.kafka.dto.OrderLifecycleEvent;
import com.xps.order.repositories.OutboxEventRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OrderEventOutboxService {
    private final OutboxEventRepository repository;
    private final ObjectMapper objectMapper;

    @Value("${app.kafka.topic.order-lifecycle}")
    private String orderLifecycleTopic;

    public void enqueueLifecycle(OrderLifecycleEvent event) {
        try {
            repository.save(OutboxEvent.builder()
                    .eventId(event.eventId())
                    .aggregateType("ORDER")
                    .aggregateId(event.orderId())
                    .topic(orderLifecycleTopic)
                    .type(event.eventType())
                    .eventVersion(event.eventVersion())
                    .correlationId(event.checkoutId())
                    .payload(objectMapper.writeValueAsString(event))
                    .sent(false)
                    .dead(false)
                    .createdAt(Instant.now())
                    .build());
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Cannot serialize order lifecycle event", exception);
        }
    }

    public static String newEventId() {
        return UUID.randomUUID().toString();
    }
}
