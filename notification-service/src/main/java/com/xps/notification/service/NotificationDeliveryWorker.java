package com.xps.notification.service;

import java.time.Duration;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import com.xps.notification.dto.request.Recipient;
import com.xps.notification.dto.request.SendEmailRequest;
import com.xps.notification.entity.NotificationDelivery;
import com.xps.notification.entity.NotificationDeliveryStatus;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class NotificationDeliveryWorker {
    private static final long MAX_BACKOFF_SECONDS = 3600;
    private static final int MAX_ERROR_LENGTH = 2000;

    private final MongoTemplate mongoTemplate;
    private final EmailService emailService;
    private final int batchSize;
    private final int staleLockSeconds;
    private final int maxAttempts;

    public NotificationDeliveryWorker(
            MongoTemplate mongoTemplate,
            EmailService emailService,
            @Value("${app.notification.batch-size:50}") int batchSize,
            @Value("${app.notification.stale-lock-seconds:120}") int staleLockSeconds,
            @Value("${app.notification.max-attempts:12}") int maxAttempts) {
        this.mongoTemplate = mongoTemplate;
        this.emailService = emailService;
        this.batchSize = batchSize;
        this.staleLockSeconds = staleLockSeconds;
        this.maxAttempts = maxAttempts;
    }

    @Scheduled(fixedDelayString = "${app.notification.worker-delay-ms:2000}")
    public void processDueDeliveries() {
        for (int processed = 0; processed < batchSize; processed++) {
            NotificationDelivery delivery = claimOne();
            if (delivery == null) {
                return;
            }
            deliver(delivery);
        }
    }

    NotificationDelivery claimOne() {
        Instant now = Instant.now();
        Instant staleBefore = now.minusSeconds(staleLockSeconds);

        Criteria pending = Criteria.where("status")
                .is(NotificationDeliveryStatus.PENDING)
                .and("nextAttemptAt")
                .lte(now);
        Criteria staleProcessing = new Criteria()
                .andOperator(
                        Criteria.where("status").is(NotificationDeliveryStatus.PROCESSING),
                        new Criteria()
                                .orOperator(
                                        Criteria.where("lockedAt").lt(staleBefore),
                                        Criteria.where("lockedAt").exists(false)));
        Query query = new Query(new Criteria().orOperator(pending, staleProcessing))
                .with(Sort.by(Sort.Direction.ASC, "createdAt"));
        Update claim = new Update()
                .set("status", NotificationDeliveryStatus.PROCESSING)
                .set("lockedAt", now)
                .set("updatedAt", now);

        return mongoTemplate.findAndModify(
                query, claim, FindAndModifyOptions.options().returnNew(true), NotificationDelivery.class);
    }

    void deliver(NotificationDelivery delivery) {
        try {
            emailService.sendEmail(SendEmailRequest.builder()
                    .to(Recipient.builder()
                            .name(delivery.getRecipient())
                            .email(delivery.getRecipient())
                            .build())
                    .subject(delivery.getSubject())
                    .htmlContent(delivery.getBody())
                    .build());
            markSent(delivery);
        } catch (Exception exception) {
            rescheduleOrMarkDead(delivery, exception);
        }
    }

    private void markSent(NotificationDelivery delivery) {
        Instant now = Instant.now();
        mongoTemplate.updateFirst(
                ownedDelivery(delivery),
                new Update()
                        .set("status", NotificationDeliveryStatus.SENT)
                        .set("sentAt", now)
                        .set("updatedAt", now)
                        .unset("lockedAt")
                        .unset("lastError"),
                NotificationDelivery.class);
    }

    private void rescheduleOrMarkDead(NotificationDelivery delivery, Exception exception) {
        Instant now = Instant.now();
        int attempts = delivery.getAttempts() + 1;
        boolean exhausted = attempts >= maxAttempts;
        Update update = new Update()
                .set("status", exhausted ? NotificationDeliveryStatus.DEAD : NotificationDeliveryStatus.PENDING)
                .set("attempts", attempts)
                .set("updatedAt", now)
                .set("lastError", errorMessage(exception))
                .unset("lockedAt");

        if (exhausted) {
            update.unset("nextAttemptAt");
        } else {
            update.set("nextAttemptAt", now.plus(backoff(attempts)));
        }

        mongoTemplate.updateFirst(ownedDelivery(delivery), update, NotificationDelivery.class);
        log.warn(
                "Email delivery {} failed on attempt {} and was moved to {}",
                delivery.getId(),
                attempts,
                exhausted ? NotificationDeliveryStatus.DEAD : NotificationDeliveryStatus.PENDING,
                exception);
    }

    private Query ownedDelivery(NotificationDelivery delivery) {
        return Query.query(Criteria.where("_id")
                .is(delivery.getId())
                .and("status")
                .is(NotificationDeliveryStatus.PROCESSING)
                .and("lockedAt")
                .is(delivery.getLockedAt()));
    }

    private Duration backoff(int attempts) {
        long seconds = Math.min(MAX_BACKOFF_SECONDS, 1L << Math.min(attempts, 20));
        return Duration.ofSeconds(seconds);
    }

    private String errorMessage(Exception exception) {
        String detail = exception.getMessage();
        String message =
                exception.getClass().getSimpleName() + (detail == null || detail.isBlank() ? "" : ": " + detail);
        return message.length() <= MAX_ERROR_LENGTH ? message : message.substring(0, MAX_ERROR_LENGTH);
    }
}
