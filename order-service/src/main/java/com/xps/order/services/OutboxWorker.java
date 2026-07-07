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
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class OutboxWorker {

    OutboxEventRepository outboxRepository;
    OutboxEventProducer outboxEventProducer;

    @Scheduled(fixedDelay = 5000)
    public void processOutbox() {
        List<OutboxEvent> events = outboxRepository.findTop20BySentFalseOrderByCreatedAtAsc();

        for (OutboxEvent event : events) {
            try {
                outboxEventProducer.publish(event);
            } catch (Exception e) {
                log.error("Failed to process outbox event: {}", event.getId(), e);
            }
        }
    }
}
