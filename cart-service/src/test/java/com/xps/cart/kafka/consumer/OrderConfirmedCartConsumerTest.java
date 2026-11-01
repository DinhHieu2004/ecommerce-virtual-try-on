package com.xps.cart.kafka.consumer;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.xps.cart.kafka.dto.OrderLifecycleEvent;
import com.xps.cart.services.CartService;

@ExtendWith(MockitoExtension.class)
class OrderConfirmedCartConsumerTest {
    @Mock
    private CartService cartService;

    @Test
    void confirmedEventRemovesPurchasedItems() {
        OrderConfirmedCartConsumer consumer = new OrderConfirmedCartConsumer(cartService);
        OrderLifecycleEvent event = event("ORDER_CONFIRMED");

        consumer.consume(event);

        verify(cartService).removePurchasedItems(event);
    }

    @Test
    void otherLifecycleEventDoesNotChangeCart() {
        OrderConfirmedCartConsumer consumer = new OrderConfirmedCartConsumer(cartService);
        OrderLifecycleEvent event = event("ORDER_SHIPPING");

        consumer.consume(event);

        verify(cartService, never()).removePurchasedItems(event);
    }

    private OrderLifecycleEvent event(String eventType) {
        return new OrderLifecycleEvent(
                "event-1",
                eventType,
                1,
                "order-1",
                "checkout-1",
                "user-1",
                "shop-1",
                "buyer@example.com",
                "CONFIRMED",
                BigDecimal.TEN,
                List.of(new OrderLifecycleEvent.PurchasedItem("product-1", "variant-1", 2)),
                Instant.now());
    }
}
