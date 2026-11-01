package com.xps.payment.kafka.producer;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.payment.entity.PaymentOutboxEvent;
import com.xps.payment.entity.PaymentOutboxStatus;
import com.xps.payment.kafka.dto.PaymentCompletedEvent;
import com.xps.payment.kafka.dto.PaymentFailedEvent;
import com.xps.payment.kafka.dto.PaymentRefundCompletedEvent;
import com.xps.payment.repository.PaymentOutboxRepository;

import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class PaymentOutboxService {
    public static final String PAYMENT_COMPLETED = "PAYMENT_COMPLETED";
    public static final String PAYMENT_FAILED = "PAYMENT_FAILED";
    public static final String PAYMENT_REFUND_COMPLETED = "PAYMENT_REFUND_COMPLETED";
    private static final int MAX_ATTEMPTS = 12;

    private final PaymentOutboxRepository repository;
    private final ObjectMapper objectMapper;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final TransactionTemplate transactionTemplate;
    private final String paymentCompletedTopic;
    private final String paymentFailedTopic;
    private final String refundCompletedTopic;

    public PaymentOutboxService(
            PaymentOutboxRepository repository,
            ObjectMapper objectMapper,
            KafkaTemplate<String, Object> kafkaTemplate,
            PlatformTransactionManager transactionManager,
            @Value("${app.kafka.topic.payment-completed}") String paymentCompletedTopic,
            @Value("${app.kafka.topic.payment-failed}") String paymentFailedTopic,
            @Value("${app.kafka.topic.payment-refund-completed}") String refundCompletedTopic) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.kafkaTemplate = kafkaTemplate;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.paymentCompletedTopic = paymentCompletedTopic;
        this.paymentFailedTopic = paymentFailedTopic;
        this.refundCompletedTopic = refundCompletedTopic;
    }

    @Transactional
    public void enqueue(String type, String aggregateId, Object event) {
        try {
            Instant now = Instant.now();
            repository.save(PaymentOutboxEvent.builder()
                    .aggregateId(aggregateId)
                    .type(type)
                    .payload(objectMapper.writeValueAsString(event))
                    .status(PaymentOutboxStatus.PENDING)
                    .attempts(0)
                    .nextAttemptAt(now)
                    .createdAt(now)
                    .updatedAt(now)
                    .build());
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to persist payment outbox event", exception);
        }
    }

    @Scheduled(fixedDelayString = "${app.outbox.publish-delay-ms:2000}")
    public void publishDueEvents() {
        claimDue().forEach(this::publishOne);
    }

    @Scheduled(cron = "${app.outbox.cleanup-cron:0 30 3 * * *}")
    @Transactional
    public void cleanupSentEvents() {
        repository.deleteSentBefore(Instant.now().minus(Duration.ofDays(30)));
    }

    private List<String> claimDue() {
        List<String> ids = transactionTemplate.execute(status -> {
            Instant now = Instant.now();
            List<PaymentOutboxEvent> events =
                    repository.findDueForUpdate(now, now.minus(Duration.ofMinutes(2)), PageRequest.of(0, 50));
            List<String> claimed = new ArrayList<>();
            events.forEach(event -> {
                event.setStatus(PaymentOutboxStatus.PROCESSING);
                event.setLockedAt(now);
                event.setUpdatedAt(now);
                repository.save(event);
                claimed.add(event.getId());
            });
            return claimed;
        });
        return ids == null ? List.of() : ids;
    }

    private void publishOne(String id) {
        PaymentOutboxEvent event = repository.findById(id).orElse(null);
        if (event == null || event.getStatus() != PaymentOutboxStatus.PROCESSING) {
            return;
        }
        try {
            Object payload = deserialize(event);
            kafkaTemplate
                    .send(topic(event.getType()), event.getAggregateId(), payload)
                    .get(10, TimeUnit.SECONDS);
            transactionTemplate.executeWithoutResult(
                    status -> repository.findById(id).ifPresent(current -> {
                        current.setStatus(PaymentOutboxStatus.SENT);
                        current.setSentAt(Instant.now());
                        current.setLockedAt(null);
                        current.setLastError(null);
                        current.setUpdatedAt(Instant.now());
                        repository.save(current);
                    }));
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            recordFailure(id, exception);
        } catch (Exception exception) {
            recordFailure(id, exception);
        }
    }

    private Object deserialize(PaymentOutboxEvent event) throws Exception {
        return switch (event.getType()) {
            case PAYMENT_COMPLETED -> objectMapper.readValue(event.getPayload(), PaymentCompletedEvent.class);
            case PAYMENT_FAILED -> objectMapper.readValue(event.getPayload(), PaymentFailedEvent.class);
            case PAYMENT_REFUND_COMPLETED -> objectMapper.readValue(
                    event.getPayload(), PaymentRefundCompletedEvent.class);
            default -> throw new IllegalArgumentException("Unsupported payment outbox type " + event.getType());
        };
    }

    private String topic(String type) {
        return switch (type) {
            case PAYMENT_COMPLETED -> paymentCompletedTopic;
            case PAYMENT_FAILED -> paymentFailedTopic;
            case PAYMENT_REFUND_COMPLETED -> refundCompletedTopic;
            default -> throw new IllegalArgumentException("Unsupported payment outbox type " + type);
        };
    }

    private void recordFailure(String id, Exception exception) {
        log.warn("Payment outbox event {} failed", id, exception);
        transactionTemplate.executeWithoutResult(
                status -> repository.findById(id).ifPresent(current -> {
                    int attempts = current.getAttempts() + 1;
                    current.setAttempts(attempts);
                    current.setStatus(
                            attempts >= MAX_ATTEMPTS ? PaymentOutboxStatus.DEAD : PaymentOutboxStatus.PENDING);
                    current.setNextAttemptAt(Instant.now().plus(backoff(attempts)));
                    current.setLockedAt(null);
                    current.setLastError(abbreviate(exception.getMessage()));
                    current.setUpdatedAt(Instant.now());
                    repository.save(current);
                }));
    }

    private Duration backoff(int attempts) {
        return Duration.ofSeconds(Math.min(3600L, 2L * (1L << Math.min(attempts - 1, 10))));
    }

    private String abbreviate(String value) {
        if (value == null) {
            return "Unknown publish failure";
        }
        return value.length() <= 2000 ? value : value.substring(0, 2000);
    }
}
