package com.xps.order.kafka.producer;

import java.util.concurrent.TimeUnit;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.kafka.dto.OrderEvent;
import com.xps.order.kafka.dto.OrderIssueEvent;
import com.xps.order.kafka.dto.OrderLifecycleEvent;

@Component
public class OutboxEventProducer {
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public OutboxEventProducer(KafkaTemplate<String, Object> kafkaTemplate, ObjectMapper objectMapper) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    /**
     * Chuyển đổi payload JSON trong OutboxEvent thành DTO tương ứng (OrderEvent, OrderLifecycleEvent...)
     * rồi gửi lên Kafka topic với key là aggregateId (orderId) để giữ đúng thứ tự xử lý theo từng đơn.
     */
    public void publish(OutboxEvent event) {
        try {
            Object message =
                    switch (event.getType()) {
                        case "ORDER_CREATED", "STOCK_RESERVATION_REQUESTED" -> objectMapper.readValue(
                                event.getPayload(), OrderEvent.class);
                        case "ORDER_CONFIRMED",
                                "ORDER_PROCESSING",
                                "ORDER_SHIPPING",
                                "ORDER_COMPLETED",
                                "ORDER_CANCELLED",
                                "ORDER_REJECTED",
                                "ORDER_REFUNDED" -> objectMapper.readValue(
                                event.getPayload(), OrderLifecycleEvent.class);

                        case "ReturnRequested",
                                "ReturnApproved",
                                "ReturnRejected",
                                "RefundRequested",
                                "ComplaintCreated",
                                "ComplaintResolved" -> objectMapper.readValue(
                                event.getPayload(), OrderIssueEvent.class);
                        default -> throw new IllegalArgumentException(
                                "Unsupported order outbox type " + event.getType());
                    };

            kafkaTemplate
                    .send(event.getTopic(), event.getAggregateId(), message)
                    .get(10, TimeUnit.SECONDS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while publishing " + event.getId(), exception);
        } catch (Exception exception) {
            throw new IllegalStateException("Cannot publish outbox event " + event.getId(), exception);
        }
    }
}
