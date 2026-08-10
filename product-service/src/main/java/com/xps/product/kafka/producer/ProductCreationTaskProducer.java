package com.xps.product.kafka.producer;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.product.dto.request.ProductRequest;
import com.xps.product.entity.ProductCreationOutboxEvent;
import com.xps.product.entity.ProductCreationOutboxStatus;
import com.xps.product.kafka.task.ProductCreationTask;
import com.xps.product.repository.ProductCreationOutboxRepository;

import lombok.extern.slf4j.Slf4j;

@Component
@Slf4j
public class ProductCreationTaskProducer {
    private static final int MAX_ATTEMPTS = 12;

    private final ProductCreationOutboxRepository repository;
    private final ObjectMapper objectMapper;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final TransactionTemplate transactionTemplate;
    private final String productCreationStartTopic;

    public ProductCreationTaskProducer(
            ProductCreationOutboxRepository repository,
            ObjectMapper objectMapper,
            KafkaTemplate<String, Object> kafkaTemplate,
            PlatformTransactionManager transactionManager,
            @Value("${app.kafka.topic.product-creation-start}") String productCreationStartTopic) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.kafkaTemplate = kafkaTemplate;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.productCreationStartTopic = productCreationStartTopic;
    }

    @Transactional
    public void publishCreationTask(
            ProductRequest request,
            String productId,
            List<String> productImagesUrls,
            Map<String, String> variantImagesUrls) {
        if (repository.findByProductId(productId).isPresent()) {
            return;
        }
        try {
            Instant now = Instant.now();
            ProductCreationTask task = ProductCreationTask.builder()
                    .productId(productId)
                    .request(request)
                    .productImagesUrls(productImagesUrls)
                    .variantImagesUrls(variantImagesUrls)
                    .build();
            repository.save(ProductCreationOutboxEvent.builder()
                    .productId(productId)
                    .payload(objectMapper.writeValueAsString(task))
                    .status(ProductCreationOutboxStatus.PENDING)
                    .attempts(0)
                    .nextAttemptAt(now)
                    .createdAt(now)
                    .updatedAt(now)
                    .build());
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to persist product creation event", exception);
        }
    }

    @Scheduled(fixedDelayString = "${app.product-creation.outbox-delay-ms:2000}")
    public void publishDueEvents() {
        claimDue().forEach(this::publishOne);
    }

    @Scheduled(cron = "${app.retention.product-creation-outbox-cleanup-cron:0 10 4 * * *}")
    @Transactional
    public void cleanupSentEvents() {
        repository.deleteSentBefore(Instant.now().minus(Duration.ofDays(30)));
    }

    private List<String> claimDue() {
        List<String> ids = transactionTemplate.execute(status -> {
            Instant now = Instant.now();
            List<ProductCreationOutboxEvent> events =
                    repository.findDueForUpdate(now, now.minus(Duration.ofMinutes(2)), PageRequest.of(0, 20));
            List<String> claimed = new ArrayList<>();
            events.forEach(event -> {
                event.setStatus(ProductCreationOutboxStatus.PROCESSING);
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
        ProductCreationOutboxEvent event = repository.findById(id).orElse(null);
        if (event == null || event.getStatus() != ProductCreationOutboxStatus.PROCESSING) {
            return;
        }
        try {
            ProductCreationTask task = objectMapper.readValue(event.getPayload(), ProductCreationTask.class);
            kafkaTemplate
                    .send(productCreationStartTopic, event.getProductId(), task)
                    .get(10, TimeUnit.SECONDS);
            transactionTemplate.executeWithoutResult(
                    status -> repository.findById(id).ifPresent(current -> {
                        current.setStatus(ProductCreationOutboxStatus.SENT);
                        current.setSentAt(Instant.now());
                        current.setLockedAt(null);
                        current.setLastError(null);
                        current.setUpdatedAt(Instant.now());
                        repository.save(current);
                    }));
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            markFailed(id, exception);
        } catch (Exception exception) {
            markFailed(id, exception);
        }
    }

    private void markFailed(String id, Exception exception) {
        log.warn("Product creation outbox {} failed", id, exception);
        transactionTemplate.executeWithoutResult(
                status -> repository.findById(id).ifPresent(current -> {
                    int attempts = current.getAttempts() + 1;
                    current.setAttempts(attempts);
                    current.setStatus(
                            attempts >= MAX_ATTEMPTS
                                    ? ProductCreationOutboxStatus.DEAD
                                    : ProductCreationOutboxStatus.PENDING);
                    current.setNextAttemptAt(
                            Instant.now().plusSeconds(Math.min(3600L, 5L << Math.min(attempts - 1, 9))));
                    current.setLockedAt(null);
                    String message = exception.getMessage();
                    current.setLastError(
                            message == null
                                    ? exception.getClass().getSimpleName()
                                    : message.substring(0, Math.min(2000, message.length())));
                    current.setUpdatedAt(Instant.now());
                    repository.save(current);
                }));
    }
}
