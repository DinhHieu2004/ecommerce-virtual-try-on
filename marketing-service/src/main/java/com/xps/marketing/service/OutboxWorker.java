package com.xps.marketing.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.xps.marketing.entity.OutboxEvent;
import com.xps.marketing.kafka.producer.PromotionOutboxEventProducer;
import com.xps.marketing.repository.OutboxEventRepository;

import lombok.AccessLevel;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class OutboxWorker {
    OutboxEventRepository outboxEventRepository;
    PromotionOutboxEventProducer promotionOutboxEventProducer;
    TransactionTemplate transactionTemplate;

    public OutboxWorker(
            OutboxEventRepository outboxEventRepository,
            PromotionOutboxEventProducer promotionOutboxEventProducer,
            PlatformTransactionManager transactionManager) {
        this.outboxEventRepository = outboxEventRepository;
        this.promotionOutboxEventProducer = promotionOutboxEventProducer;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Scheduled(fixedDelay = 5000)
    public void processOutbox() {
        for (String eventId : claimDue()) {
            OutboxEvent event = outboxEventRepository.findById(eventId).orElse(null);
            if (event == null) continue;
            try {
                promotionOutboxEventProducer.publish(event);
                transactionTemplate.executeWithoutResult(
                        status -> outboxEventRepository.findById(eventId).ifPresent(current -> {
                            current.setSent(true);
                            current.setSentAt(Instant.now());
                            current.setLockedAt(null);
                            current.setLastError(null);
                            outboxEventRepository.save(current);
                        }));
            } catch (Exception exception) {
                log.warn("Marketing outbox event {} failed", eventId, exception);
                recordFailure(eventId, exception);
            }
        }
    }

    @Scheduled(cron = "${app.outbox.cleanup-cron:0 0 3 * * *}")
    @Transactional
    public void cleanupSentEvents() {
        outboxEventRepository.deleteSentBefore(Instant.now().minus(Duration.ofDays(30)));
    }

    private List<String> claimDue() {
        List<String> ids = transactionTemplate.execute(status -> {
            Instant now = Instant.now();
            List<OutboxEvent> events = outboxEventRepository.findDueForUpdate(
                    now, now.minus(Duration.ofMinutes(2)), PageRequest.of(0, 50));
            List<String> claimed = new ArrayList<>();
            events.forEach(event -> {
                event.setLockedAt(now);
                outboxEventRepository.save(event);
                claimed.add(event.getId());
            });
            return claimed;
        });
        return ids == null ? List.of() : ids;
    }

    private void recordFailure(String id, Exception failure) {
        transactionTemplate.executeWithoutResult(
                status -> outboxEventRepository.findById(id).ifPresent(event -> {
                    int attempts = event.getAttempts() + 1;
                    event.setAttempts(attempts);
                    event.setDead(attempts >= 12);
                    event.setNextAttemptAt(Instant.now().plusSeconds(Math.min(3600L, 2L << Math.min(attempts, 10))));
                    event.setLockedAt(null);
                    String message = failure.getMessage() == null ? "Unknown publish error" : failure.getMessage();
                    event.setLastError(message.length() <= 2000 ? message : message.substring(0, 2000));
                    outboxEventRepository.save(event);
                }));
    }
}
