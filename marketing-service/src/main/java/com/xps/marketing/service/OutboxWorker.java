package com.xps.marketing.service;

import java.util.List;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import com.xps.marketing.entity.OutboxEvent;
import com.xps.marketing.kafka.producer.PromotionOutboxEventProducer;
import com.xps.marketing.repository.OutboxEventRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class OutboxWorker {
    OutboxEventRepository outboxEventRepository;
    PromotionOutboxEventProducer promotionOutboxEventProducer;

    @Scheduled(fixedDelay = 5000)
    public void processOutbox() {
        List<OutboxEvent> events = outboxEventRepository.findTop50BySentFalseOrderByCreatedAtAsc();
        for (OutboxEvent event : events) {
            try {
                promotionOutboxEventProducer.publish(event);
            } catch (Exception ignored) {
            }
        }
    }
}
