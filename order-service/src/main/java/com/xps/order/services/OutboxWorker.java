package com.xps.order.services;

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

import com.xps.order.entity.OutboxEvent;
import com.xps.order.kafka.producer.OutboxEventProducer;
import com.xps.order.repositories.OutboxEventRepository;

import lombok.AccessLevel;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class OutboxWorker {

    OutboxEventRepository outboxRepository;
    OutboxEventProducer outboxEventProducer;
    TransactionTemplate transactionTemplate;

    public OutboxWorker(
            OutboxEventRepository outboxRepository,
            OutboxEventProducer outboxEventProducer,
            PlatformTransactionManager transactionManager) {
        this.outboxRepository = outboxRepository;
        this.outboxEventProducer = outboxEventProducer;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    /**
     * Worker chạy định kỳ mỗi 5 giây: lấy các OutboxEvent chưa gửi (như giữ kho hoặc ORDER_CONFIRMED)
     * và đẩy sang Kafka; nếu lỗi sẽ tăng số lần thử và hẹn lịch retry theo backoff.
     */
    @Scheduled(fixedDelay = 5000)
    public void processOutbox() {
        for (String eventId : claimDue()) {
            OutboxEvent event = outboxRepository.findById(eventId).orElse(null);
            if (event == null) continue;
            try {
                outboxEventProducer.publish(event);
                transactionTemplate.executeWithoutResult(
                        status -> outboxRepository.findById(eventId).ifPresent(e -> {
                            e.setSent(true);
                            e.setSentAt(Instant.now());
                            e.setLockedAt(null);
                            e.setLastError(null);
                            outboxRepository.save(e);
                        }));
            } catch (Exception e) {
                log.error("Failed to process outbox event: {}", event.getId(), e);
                recordFailure(eventId, e);
            }
        }
    }

    @Scheduled(cron = "${app.outbox.cleanup-cron:0 15 3 * * *}")
    @Transactional
    public void cleanupSentEvents() {
        outboxRepository.deleteSentBefore(Instant.now().minus(Duration.ofDays(30)));
    }

    private List<String> claimDue() {
        List<String> ids = transactionTemplate.execute(status -> {
            Instant now = Instant.now();
            List<OutboxEvent> events =
                    outboxRepository.findDueForUpdate(now, now.minus(Duration.ofMinutes(2)), PageRequest.of(0, 20));
            List<String> claimed = new ArrayList<>();
            events.forEach(event -> {
                event.setLockedAt(now);
                outboxRepository.save(event);
                claimed.add(event.getId());
            });
            return claimed;
        });
        return ids == null ? List.of() : ids;
    }

    private void recordFailure(String eventId, Exception failure) {
        transactionTemplate.executeWithoutResult(
                status -> outboxRepository.findById(eventId).ifPresent(event -> {
                    int attempts = event.getAttempts() + 1;
                    event.setAttempts(attempts);
                    event.setDead(attempts >= 12);
                    event.setNextAttemptAt(Instant.now().plusSeconds(Math.min(3600L, 2L << Math.min(attempts, 10))));
                    event.setLockedAt(null);
                    String message = failure.getMessage() == null ? "Unknown publish error" : failure.getMessage();
                    event.setLastError(message.length() <= 2000 ? message : message.substring(0, 2000));
                    outboxRepository.save(event);
                }));
    }
}
