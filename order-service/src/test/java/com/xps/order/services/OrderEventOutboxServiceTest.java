package com.xps.order.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.kafka.dto.OrderLifecycleEvent;
import com.xps.order.repositories.OutboxEventRepository;

@ExtendWith(MockitoExtension.class)
class OrderEventOutboxServiceTest {
    @Mock
    OutboxEventRepository repository;

    OrderEventOutboxService service;

    @BeforeEach
    void setUp() {
        service = new OrderEventOutboxService(repository, new ObjectMapper().findAndRegisterModules());
        ReflectionTestUtils.setField(service, "orderLifecycleTopic", "order-lifecycle-topic");
    }

    @Test
    void storesLifecycleTypeTopicAndStableEventId() {
        OrderLifecycleEvent event = new OrderLifecycleEvent(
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
                List.of(),
                Instant.parse("2026-10-03T00:00:00Z"));

        service.enqueueLifecycle(event);

        ArgumentCaptor<OutboxEvent> captor = ArgumentCaptor.forClass(OutboxEvent.class);
        verify(repository).save(captor.capture());
        OutboxEvent saved = captor.getValue();
        assertThat(saved.getEventId()).isEqualTo("event-1");
        assertThat(saved.getType()).isEqualTo("ORDER_CONFIRMED");
        assertThat(saved.getTopic()).isEqualTo("order-lifecycle-topic");
        assertThat(saved.getAggregateId()).isEqualTo("order-1");
        assertThat(saved.getCorrelationId()).isEqualTo("checkout-1");
        assertThat(saved.getPayload()).contains("\"eventId\":\"event-1\"");
    }
}
