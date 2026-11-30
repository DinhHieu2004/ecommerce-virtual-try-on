package com.xps.order.services.checkout;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.xps.order.entity.CheckoutSaga;
import com.xps.order.entity.CheckoutSagaOrder;
import com.xps.order.entity.CheckoutSagaState;
import com.xps.order.entity.Order;
import com.xps.order.entity.OrderStatus;
import com.xps.order.entity.PaymentStatus;
import com.xps.order.repositories.CheckoutSagaOrderRepository;
import com.xps.order.repositories.CheckoutSagaRepository;
import com.xps.order.repositories.OrderRepository;

@ExtendWith(MockitoExtension.class)
class CheckoutSagaServiceTest {
    @Mock
    private CheckoutSagaRepository sagaRepository;

    @Mock
    private CheckoutSagaOrderRepository sagaOrderRepository;

    @Mock
    private OrderRepository orderRepository;

    @Test
    void finalSuccessfulStockResultMovesSagaToStockReserved() {
        CheckoutSagaService service = new CheckoutSagaService(sagaRepository, sagaOrderRepository, orderRepository);
        CheckoutSaga saga = CheckoutSaga.builder()
                .sagaId("saga-1")
                .state(CheckoutSagaState.STOCK_PENDING)
                .build();
        CheckoutSagaOrder sagaOrder = CheckoutSagaOrder.builder()
                .sagaId("saga-1")
                .orderId("order-1")
                .stockReserved(false)
                .build();
        when(sagaOrderRepository.findByOrderId("order-1")).thenReturn(Optional.of(sagaOrder));
        when(sagaRepository.findById("saga-1")).thenReturn(Optional.of(saga));
        when(sagaOrderRepository.findAllBySagaId("saga-1")).thenReturn(List.of(sagaOrder));

        CheckoutSagaService.StockDecision decision = service.recordStockResult("order-1", true, "SUCCESS");

        assertThat(decision.handled()).isTrue();
        assertThat(decision.continueSaga()).isTrue();
        assertThat(sagaOrder.isStockReserved()).isTrue();
        assertThat(saga.getState()).isEqualTo(CheckoutSagaState.STOCK_RESERVED);
        verify(sagaRepository).save(saga);
    }

    @Test
    void failedStockResultMovesPendingOrdersToCompensation() {
        CheckoutSagaService service = new CheckoutSagaService(sagaRepository, sagaOrderRepository, orderRepository);
        CheckoutSaga saga = CheckoutSaga.builder()
                .sagaId("saga-1")
                .state(CheckoutSagaState.STOCK_PENDING)
                .build();
        CheckoutSagaOrder sagaOrder =
                CheckoutSagaOrder.builder().sagaId("saga-1").orderId("order-1").build();
        Order order = Order.builder()
                .status(OrderStatus.PENDING)
                .paymentStatus(PaymentStatus.UNPAID)
                .build();
        when(sagaOrderRepository.findByOrderId("order-1")).thenReturn(Optional.of(sagaOrder));
        when(sagaRepository.findById("saga-1")).thenReturn(Optional.of(saga));
        when(sagaOrderRepository.findAllBySagaId("saga-1")).thenReturn(List.of(sagaOrder));
        when(orderRepository.findById("order-1")).thenReturn(Optional.of(order));

        CheckoutSagaService.StockDecision decision = service.recordStockResult("order-1", false, "OUT_OF_STOCK");

        assertThat(decision.compensate()).isTrue();
        assertThat(saga.getState()).isEqualTo(CheckoutSagaState.COMPENSATING);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.REJECTED);
        verify(orderRepository).save(order);
        verify(sagaRepository).save(saga);
    }
}
