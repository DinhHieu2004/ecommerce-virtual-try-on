package com.xps.order.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.order.kafka.dto.PaymentFailedEvent;
import com.xps.order.services.OrderService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class PaymentFailedConsumer {

    private final OrderService orderService;

    /**
     * Lắng nghe sự kiện thanh toán thất bại từ payment-service để hủy đơn và chạy bồi hoàn Saga.
     */
    @KafkaListener(topics = "${app.kafka.topic.payment-failed}", groupId = "${app.kafka.consumer.workflow-group}")
    public void handlePaymentFailed(PaymentFailedEvent event) {
        orderService.markPaymentFailed(
                event.orderId(),
                event.paymentId(),
                event.userId(),
                event.paymentMethod(),
                event.amount(),
                event.reason(),
                event.failedAt());
    }
}
