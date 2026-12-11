package com.xps.identity.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.xps.identity.entity.OutboxEvent;
import com.xps.identity.kafka.producer.OutboxEventProducer;
import com.xps.identity.repository.OutboxEventRepository;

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
     * Worker chạy định kỳ để lấy các event đến hạn
     * và publish lên Kafka.
     */
    @Scheduled(fixedDelayString = "${app.outbox.poll-interval:5000}")
    public void processOutbox() {

        for (String eventId : claimDue()) {

            OutboxEvent event = outboxRepository.findById(eventId).orElse(null);

            if (event == null) {
                continue;
            }

            try {
                // Publish Kafka và chờ acknowledgement.
                outboxEventProducer.publish(event);

                // Chỉ đánh dấu sent khi Kafka xác nhận thành công.
                transactionTemplate.executeWithoutResult(status -> {
                    outboxRepository.findById(eventId).ifPresent(e -> {
                        e.setSent(true);
                        e.setSentAt(Instant.now());
                        e.setLockedAt(null);
                        e.setLastError(null);

                        outboxRepository.save(e);
                    });
                });

                log.info("Outbox event published successfully: {}", event.getEventId());

            } catch (Exception exception) {

                log.error("Failed to publish outbox event: {}", event.getEventId(), exception);

                recordFailure(eventId, exception);
            }
        }
    }

    /**
     * Claim các event chưa gửi.
     *
     * Transaction chỉ tồn tại trong lúc lấy và lock event.
     * Sau khi commit, worker mới gửi Kafka.
     */
    private List<String> claimDue() {

        List<String> ids = transactionTemplate.execute(status -> {
            Instant now = Instant.now();

            List<OutboxEvent> events = outboxRepository.findDueForUpdate(now, now.minus(Duration.ofMinutes(5)), 20);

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

    /**
     * Ghi nhận lỗi và tính thời gian retry.
     */
    private void recordFailure(String eventId, Exception failure) {

        transactionTemplate.executeWithoutResult(status -> {
            outboxRepository.findById(eventId).ifPresent(event -> {
                int attempts = event.getAttempts() + 1;

                event.setAttempts(attempts);

                // Tối đa 12 lần thử.
                event.setDead(attempts >= 12);

                if (!event.isDead()) {

                    long delay = Math.min(3600L, 2L << Math.min(attempts, 10));

                    event.setNextAttemptAt(Instant.now().plusSeconds(delay));
                }

                event.setLockedAt(null);

                String message = failure.getMessage() == null ? "Unknown publish error" : failure.getMessage();

                event.setLastError(message.length() <= 2000 ? message : message.substring(0, 2000));

                outboxRepository.save(event);
            });
        });
    }

    /**
     * Xóa event đã publish sau 30 ngày.
     */
    @Scheduled(cron = "${app.outbox.cleanup-cron:0 15 3 * * *}")
    public void cleanupSentEvents() {

        transactionTemplate.executeWithoutResult(status -> {
            int deleted = outboxRepository.deleteSentBefore(Instant.now().minus(Duration.ofDays(30)));

            log.info("Cleaned up {} published outbox events", deleted);
        });
    }
}
