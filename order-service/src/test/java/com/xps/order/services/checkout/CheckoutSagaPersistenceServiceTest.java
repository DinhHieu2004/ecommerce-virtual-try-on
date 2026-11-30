package com.xps.order.services.checkout;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.entity.CheckoutSaga;
import com.xps.order.entity.CheckoutSagaOrder;
import com.xps.order.entity.Order;
import com.xps.order.entity.OrderItem;
import com.xps.order.entity.OrderStatus;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.entity.PaymentMethod;
import com.xps.order.entity.PaymentStatus;
import com.xps.order.repositories.CheckoutSagaOrderRepository;
import com.xps.order.repositories.CheckoutSagaRepository;
import com.xps.order.repositories.OrderRepository;
import com.xps.order.repositories.OutboxEventRepository;

@ExtendWith(MockitoExtension.class)
class CheckoutSagaPersistenceServiceTest {
    @Mock
    private CheckoutSagaRepository sagaRepository;

    @Mock
    private CheckoutSagaOrderRepository sagaOrderRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OutboxEventRepository outboxEventRepository;

    @Test
    void startPersistsSagaOrdersAndDurableStockCommandsTogether() {
        CheckoutSagaPersistenceService service = new CheckoutSagaPersistenceService(
                sagaRepository,
                sagaOrderRepository,
                orderRepository,
                outboxEventRepository,
                new ObjectMapper(),
                "order-stock-topic");
        CheckoutSaga saga = CheckoutSaga.builder()
                .checkoutId("checkout-1")
                .userId("user-1")
                .paymentMethod(PaymentMethod.COD)
                .build();
        Order order = orderDraft();
        AtomicInteger sequence = new AtomicInteger();
        when(sagaRepository.save(any(CheckoutSaga.class))).thenAnswer(invocation -> {
            CheckoutSaga saved = invocation.getArgument(0);
            if (saved.getSagaId() == null) {
                saved.setSagaId("saga-1");
            }
            return saved;
        });
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
            Order saved = invocation.getArgument(0);
            saved.setOrderId("order-" + sequence.incrementAndGet());
            return saved;
        });

        List<Order> saved = service.start(saga, List.of(order));

        assertThat(saved).singleElement().extracting(Order::getOrderId).isEqualTo("order-1");
        assertThat(saga.getState().name()).isEqualTo("STOCK_PENDING");
        ArgumentCaptor<CheckoutSagaOrder> sagaOrderCaptor = ArgumentCaptor.forClass(CheckoutSagaOrder.class);
        verify(sagaOrderRepository).save(sagaOrderCaptor.capture());
        assertThat(sagaOrderCaptor.getValue().getSagaId()).isEqualTo("saga-1");
        assertThat(sagaOrderCaptor.getValue().getOrderId()).isEqualTo("order-1");
        ArgumentCaptor<OutboxEvent> outboxCaptor = ArgumentCaptor.forClass(OutboxEvent.class);
        verify(outboxEventRepository).save(outboxCaptor.capture());
        assertThat(outboxCaptor.getValue().getType()).isEqualTo("STOCK_RESERVATION_REQUESTED");
        assertThat(outboxCaptor.getValue().getTopic()).isEqualTo("order-stock-topic");
        assertThat(outboxCaptor.getValue().getCorrelationId()).isEqualTo("checkout-1");
        assertThat(outboxCaptor.getValue().getPayload()).contains("order-1", "variant-1");
    }

    private Order orderDraft() {
        Order order = Order.builder()
                .userId("user-1")
                .checkoutKey("checkout-1")
                .shopId("shop-1")
                .status(OrderStatus.PENDING)
                .paymentStatus(PaymentStatus.UNPAID)
                .paymentMethod(PaymentMethod.COD)
                .totalAmount(BigDecimal.TEN)
                .totalPrice(BigDecimal.TEN)
                .build();
        order.setItems(List.of(OrderItem.builder()
                .order(order)
                .productId("product-1")
                .variantInfo("variant-1")
                .quantity(1)
                .unitPrice(BigDecimal.TEN)
                .subtotal(BigDecimal.TEN)
                .discountAmount(BigDecimal.ZERO)
                .finalPrice(BigDecimal.TEN)
                .shopId("shop-1")
                .productName("Product")
                .build()));
        return order;
    }
}
