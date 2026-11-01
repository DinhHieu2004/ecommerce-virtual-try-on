package com.xps.order.kafka.producer;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CompletableFuture;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.kafka.core.KafkaTemplate;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.kafka.dto.OrderEvent;
import com.xps.order.kafka.dto.OrderLifecycleEvent;

@ExtendWith(MockitoExtension.class)
class OutboxEventProducerTest {
    @Mock
    KafkaTemplate<String, Object> kafkaTemplate;

    OutboxEventProducer producer;
    ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper().findAndRegisterModules();
        producer = new OutboxEventProducer(kafkaTemplate, objectMapper);
        when(kafkaTemplate.send(any(String.class), any(String.class), any()))
                .thenReturn(CompletableFuture.completedFuture(null));
    }

    @Test
    void publishesOrderCreatedAsOrderEvent() throws Exception {
        OrderEvent message = new OrderEvent("order-1", List.of(new OrderEvent.Item("product-1", "variant-1", 2)));
        OutboxEvent outbox = OutboxEvent.builder()
                .id("outbox-1")
                .topic("order-stock-topic")
                .aggregateId("order-1")
                .type("ORDER_CREATED")
                .payload(objectMapper.writeValueAsString(message))
                .build();

        producer.publish(outbox);

        verify(kafkaTemplate).send(eq("order-stock-topic"), eq("order-1"), any(OrderEvent.class));
    }

    @Test
    void publishesOrderConfirmedAsLifecycleEvent() throws Exception {
        OrderLifecycleEvent message = new OrderLifecycleEvent(
                "event-1",
                "ORDER_CONFIRMED",
                1,
                "order-1",
                "checkout-1",
                "user-1",
                "shop-1",
                "buyer@example.com",
                "CONFIRMED",
                BigDecimal.TEN,
                List.of(new OrderLifecycleEvent.PurchasedItem("product-1", "variant-1", 1)),
                Instant.parse("2026-10-03T00:00:00Z"));
        OutboxEvent outbox = OutboxEvent.builder()
                .id("outbox-1")
                .topic("order-lifecycle-topic")
                .aggregateId("order-1")
                .type("ORDER_CONFIRMED")
                .payload(objectMapper.writeValueAsString(message))
                .build();

        producer.publish(outbox);

        verify(kafkaTemplate).send(eq("order-lifecycle-topic"), eq("order-1"), any(OrderLifecycleEvent.class));
    }
}
