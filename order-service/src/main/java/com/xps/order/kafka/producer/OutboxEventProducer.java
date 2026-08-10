package com.xps.order.kafka.producer;

import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.kafka.dto.OrderEvent;
import com.xps.order.kafka.dto.OrderIssueEvent;

@Component
public class OutboxEventProducer {
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final ObjectMapper objectMapper;
    private final String orderStockTopic;
    private final String orderIssueTopic;

    public OutboxEventProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            ObjectMapper objectMapper,
            @Value("${app.kafka.topic.order-stock}") String orderStockTopic,
            @Value("${app.kafka.topic.order-issue}") String orderIssueTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
        this.orderStockTopic = orderStockTopic;
        this.orderIssueTopic = orderIssueTopic;
    }

    public void publish(OutboxEvent event) {
        try {
            if ("ORDER_CREATED".equalsIgnoreCase(event.getType())) {
                OrderEvent orderEvent = objectMapper.readValue(event.getPayload(), OrderEvent.class);
                kafkaTemplate
                        .send(orderStockTopic, orderEvent.orderId(), orderEvent)
                        .get(10, TimeUnit.SECONDS);
            } else {
                OrderIssueEvent issueEvent = objectMapper.readValue(event.getPayload(), OrderIssueEvent.class);
                kafkaTemplate
                        .send(orderIssueTopic, issueEvent.issueId(), issueEvent)
                        .get(10, TimeUnit.SECONDS);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while publishing outbox event " + event.getId(), e);
        } catch (ExecutionException e) {
            throw new IllegalStateException("Kafka publish failed for outbox event " + event.getId(), e);
        } catch (TimeoutException e) {
            throw new IllegalStateException("Kafka publish timed out for outbox event " + event.getId(), e);
        } catch (Exception e) {
            throw new IllegalStateException("Cannot publish outbox event " + event.getId(), e);
        }
    }
}
