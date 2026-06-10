package com.xps.order.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.order.kafka.dto.OrderDeliveredEvent;
import com.xps.order.services.OrderService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OrderDeliveredConsumer {

    private final OrderService orderService;

    @KafkaListener(topics = "${app.kafka.topic.order-delivered}", groupId = "${app.kafka.consumer.workflow-group}")
    public void handleOrderDelivered(OrderDeliveredEvent event) {
        orderService.markOrderDelivered(event.orderId(), event.deliveredAt());
    }
}
