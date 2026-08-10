package com.xps.payment.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.payment.kafka.dto.OrderIssueEvent;
import com.xps.payment.service.PaymentService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OrderIssueConsumer {
    private final PaymentService paymentService;

    @KafkaListener(topics = "${app.kafka.topic.order-issue}", groupId = "payment-refund-workflow-group")
    public void consume(OrderIssueEvent event) {
        if (event != null && "RefundRequested".equals(event.eventType())) {
            paymentService.requestRefundByOrder(
                    event.orderId(),
                    event.requesterId(),
                    event.issueKind() + " " + event.issueId() + ": " + event.note());
        }
    }
}
