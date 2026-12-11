package com.xps.cart.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.cart.kafka.dto.OrderLifecycleEvent;
import com.xps.cart.services.CartService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OrderConfirmedCartConsumer {
    private final CartService cartService;

    /**
     * Khi đơn hàng đã được xác nhận (ORDER_CONFIRMED), tự động xóa các sản phẩm đã mua khỏi giỏ hàng.
     */
    @KafkaListener(
            topics = "${app.kafka.topic.order-lifecycle}",
            groupId = "${app.kafka.consumer.order-lifecycle-group}")
    public void consume(OrderLifecycleEvent event) {
        if ("ORDER_CONFIRMED".equals(event.eventType())) {
            cartService.removePurchasedItems(event);
        }
    }
}
