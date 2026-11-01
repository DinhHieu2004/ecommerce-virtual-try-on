package com.xps.notification.kafka.consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DuplicateKeyException;

import com.xps.notification.entity.NotificationDelivery;
import com.xps.notification.entity.NotificationDeliveryStatus;
import com.xps.notification.kafka.dto.OrderLifecycleEvent;
import com.xps.notification.repository.NotificationDeliveryRepository;

@ExtendWith(MockitoExtension.class)
class OrderLifecycleNotificationConsumerTest {
    @Mock
    private NotificationDeliveryRepository repository;

    @Test
    void consumeCreatesPendingEmailDelivery() {
        OrderLifecycleNotificationConsumer consumer = new OrderLifecycleNotificationConsumer(repository);

        consumer.consume(event("event-1", "ORDER_CONFIRMED", "buyer@example.com"));

        ArgumentCaptor<NotificationDelivery> captor = ArgumentCaptor.forClass(NotificationDelivery.class);
        verify(repository).insert(captor.capture());
        NotificationDelivery delivery = captor.getValue();
        assertThat(delivery.getEventId()).isEqualTo("event-1");
        assertThat(delivery.getEventType()).isEqualTo("ORDER_CONFIRMED");
        assertThat(delivery.getAggregateId()).isEqualTo("order-1");
        assertThat(delivery.getChannel()).isEqualTo("EMAIL");
        assertThat(delivery.getRecipient()).isEqualTo("buyer@example.com");
        assertThat(delivery.getStatus()).isEqualTo(NotificationDeliveryStatus.PENDING);
        assertThat(delivery.getNextAttemptAt()).isNotNull();
    }

    @Test
    void consumeTreatsDuplicateDeliveryAsAlreadyHandled() {
        OrderLifecycleNotificationConsumer consumer = new OrderLifecycleNotificationConsumer(repository);
        doThrow(new DuplicateKeyException("duplicate")).when(repository).insert(any(NotificationDelivery.class));

        assertThatCode(() -> consumer.consume(event("event-1", "ORDER_CONFIRMED", "buyer@example.com")))
                .doesNotThrowAnyException();
    }

    @Test
    void consumeRecordsMissingRecipientAsDeadDelivery() {
        OrderLifecycleNotificationConsumer consumer = new OrderLifecycleNotificationConsumer(repository);

        consumer.consume(event("event-2", "ORDER_COMPLETED", null));

        ArgumentCaptor<NotificationDelivery> captor = ArgumentCaptor.forClass(NotificationDelivery.class);
        verify(repository).insert(captor.capture());
        assertThat(captor.getValue().getStatus()).isEqualTo(NotificationDeliveryStatus.DEAD);
        assertThat(captor.getValue().getLastError()).contains("recipientEmail");
        assertThat(captor.getValue().getNextAttemptAt()).isNull();
    }

    private OrderLifecycleEvent event(String eventId, String eventType, String recipientEmail) {
        return new OrderLifecycleEvent(
                eventId,
                eventType,
                1,
                "order-1",
                "checkout-1",
                "user-1",
                "shop-1",
                recipientEmail,
                "CONFIRMED",
                BigDecimal.TEN,
                List.of(),
                Instant.now());
    }
}
