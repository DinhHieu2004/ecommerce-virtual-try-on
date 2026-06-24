package com.xps.payment.kafka.producer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.payment.kafka.dto.PaymentCompletedEvent;
import com.xps.payment.kafka.dto.PaymentFailedEvent;
import com.xps.payment.kafka.dto.PaymentRefundCompletedEvent;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class PaymentEventProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Value("${app.kafka.topic.payment-completed}")
    private String paymentCompletedTopic;

    @Value("${app.kafka.topic.payment-failed}")
    private String paymentFailedTopic;

    @Value("${app.kafka.topic.payment-refund-completed}")
    private String paymentRefundCompletedTopic;

    public void publishPaymentCompleted(PaymentCompletedEvent event) {
        kafkaTemplate.send(paymentCompletedTopic, event.orderId(), event);
    }

    public void publishPaymentFailed(PaymentFailedEvent event) {
        kafkaTemplate.send(paymentFailedTopic, event.orderId(), event);
    }

    public void publishPaymentRefundCompleted(PaymentRefundCompletedEvent event) {
        kafkaTemplate.send(paymentRefundCompletedTopic, event.orderId(), event);
    }
}
