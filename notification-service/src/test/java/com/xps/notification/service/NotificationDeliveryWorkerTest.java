package com.xps.notification.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;

import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

import com.xps.notification.dto.request.SendEmailRequest;
import com.xps.notification.entity.NotificationDelivery;
import com.xps.notification.entity.NotificationDeliveryStatus;

@ExtendWith(MockitoExtension.class)
class NotificationDeliveryWorkerTest {
    @Mock
    private MongoTemplate mongoTemplate;

    @Mock
    private EmailService emailService;

    private NotificationDeliveryWorker worker;

    @BeforeEach
    void setUp() {
        worker = new NotificationDeliveryWorker(mongoTemplate, emailService, 50, 300, 12);
    }

    @Test
    void processDueDeliveriesSendsEmailAndMarksDeliverySent() {
        NotificationDelivery delivery = delivery(0);
        when(mongoTemplate.findAndModify(
                        any(Query.class),
                        any(Update.class),
                        any(FindAndModifyOptions.class),
                        eq(NotificationDelivery.class)))
                .thenReturn(delivery)
                .thenReturn(null);

        worker.processDueDeliveries();

        ArgumentCaptor<SendEmailRequest> emailCaptor = ArgumentCaptor.forClass(SendEmailRequest.class);
        verify(emailService).sendEmail(emailCaptor.capture());
        assertThat(emailCaptor.getValue().getTo().getEmail()).isEqualTo("buyer@example.com");

        ArgumentCaptor<Update> updateCaptor = ArgumentCaptor.forClass(Update.class);
        verify(mongoTemplate).updateFirst(any(Query.class), updateCaptor.capture(), eq(NotificationDelivery.class));
        Document set = updateCaptor.getValue().getUpdateObject().get("$set", Document.class);
        assertThat(set.get("status")).isEqualTo(NotificationDeliveryStatus.SENT);
    }

    @Test
    void processDueDeliveriesMarksDeliveryDeadAfterLastAttempt() {
        NotificationDelivery delivery = delivery(11);
        when(mongoTemplate.findAndModify(
                        any(Query.class),
                        any(Update.class),
                        any(FindAndModifyOptions.class),
                        eq(NotificationDelivery.class)))
                .thenReturn(delivery)
                .thenReturn(null);
        when(emailService.sendEmail(any(SendEmailRequest.class))).thenThrow(new RuntimeException("provider down"));

        worker.processDueDeliveries();

        ArgumentCaptor<Update> updateCaptor = ArgumentCaptor.forClass(Update.class);
        verify(mongoTemplate).updateFirst(any(Query.class), updateCaptor.capture(), eq(NotificationDelivery.class));
        Document update = updateCaptor.getValue().getUpdateObject();
        Document set = update.get("$set", Document.class);
        assertThat(set.get("status")).isEqualTo(NotificationDeliveryStatus.DEAD);
        assertThat(set.get("attempts")).isEqualTo(12);
        assertThat(set.get("lastError")).isEqualTo("RuntimeException: provider down");
        assertThat(update.get("$unset", Document.class)).containsKey("nextAttemptAt");
    }

    private NotificationDelivery delivery(int attempts) {
        return NotificationDelivery.builder()
                .id("delivery-1")
                .eventId("event-1")
                .eventType("ORDER_CONFIRMED")
                .aggregateId("order-1")
                .channel("EMAIL")
                .recipient("buyer@example.com")
                .subject("Order confirmed")
                .body("Your order was confirmed")
                .status(NotificationDeliveryStatus.PROCESSING)
                .attempts(attempts)
                .lockedAt(Instant.now())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();
    }
}
