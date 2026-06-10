package com.xps.order.services;

import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import com.xps.order.entity.OutboxEvent;
import com.xps.order.kafka.producer.OutboxEventProducer;
import com.xps.order.repositories.OutboxEventRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class OutboxWorker {

    OutboxEventRepository outboxRepository;
    OutboxEventProducer outboxEventProducer;

    @Scheduled(fixedDelay = 5000)
    public void processOutbox() {
        List<OutboxEvent> events = outboxRepository.findTop20BySentFalseOrderByCreatedAtAsc();

        for (OutboxEvent event : events) {
            event.setSent(true);
            outboxRepository.save(event);
            try {
                outboxEventProducer.publish(event);
            } catch (Exception e) {
                System.err.println("Failed to process outbox event: " + event.getId() + " - " + e.getMessage());
            }
        }
    }
}
