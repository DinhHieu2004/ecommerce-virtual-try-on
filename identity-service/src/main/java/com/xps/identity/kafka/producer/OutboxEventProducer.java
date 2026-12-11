package com.xps.identity.kafka.producer;

import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

import org.apache.kafka.clients.producer.ProducerRecord;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.identity.entity.OutboxEvent;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OutboxEventProducer {
    private final KafkaTemplate<String, String> kafkaTemplate;

    public void publish(OutboxEvent event) throws ExecutionException, InterruptedException, TimeoutException {

        ProducerRecord<String, String> record =
                new ProducerRecord<>(event.getTopic(), event.getAggregateId(), event.getPayload());
        record.headers().add("eventType", event.getType().getBytes(StandardCharsets.UTF_8));

        if (event.getCorrelationId() != null) {
            record.headers().add("correlationId", event.getCorrelationId().getBytes(StandardCharsets.UTF_8));
        }
        kafkaTemplate.send(record).get(10, TimeUnit.SECONDS);
    }
}
