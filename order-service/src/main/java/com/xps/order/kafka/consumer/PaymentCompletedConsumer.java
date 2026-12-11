package com.xps.order.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.order.kafka.dto.PaymentCompletedEvent;
import com.xps.order.services.OrderService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class PaymentCompletedConsumer {

    private final OrderService orderService;

    /**
     * Lắng nghe sự kiện thanh toán thành công từ payment-service để xác nhận đơn hàng.
     */
    @KafkaListener(topics = "${app.kafka.topic.payment-completed}", groupId = "${app.kafka.consumer.workflow-group}")
    public void handlePaymentCompleted(PaymentCompletedEvent event) {
        orderService.markPaymentCompleted(
                event.orderId(),
                event.paymentId(),
                event.userId(),
                event.paymentMethod(),
                event.amount(),
                event.transactionId(),
                event.completedAt());
    }
}
