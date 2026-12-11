package com.xps.order.services.checkout;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.order.entity.CheckoutSaga;
import com.xps.order.entity.CheckoutSagaOrder;
import com.xps.order.entity.CheckoutSagaState;
import com.xps.order.entity.Order;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.kafka.dto.OrderEvent;
import com.xps.order.repositories.CheckoutSagaOrderRepository;
import com.xps.order.repositories.CheckoutSagaRepository;
import com.xps.order.repositories.OrderRepository;
import com.xps.order.repositories.OutboxEventRepository;

@Service
public class CheckoutSagaPersistenceService {
    private final CheckoutSagaRepository sagaRepository;
    private final CheckoutSagaOrderRepository sagaOrderRepository;
    private final OrderRepository orderRepository;
    private final OutboxEventRepository outboxEventRepository;
    private final ObjectMapper objectMapper;
    private final String orderStockTopic;

    public CheckoutSagaPersistenceService(
            CheckoutSagaRepository sagaRepository,
            CheckoutSagaOrderRepository sagaOrderRepository,
            OrderRepository orderRepository,
            OutboxEventRepository outboxEventRepository,
            ObjectMapper objectMapper,
            @Value("${app.kafka.topic.order-stock}") String orderStockTopic) {
        this.sagaRepository = sagaRepository;
        this.sagaOrderRepository = sagaOrderRepository;
        this.orderRepository = orderRepository;
        this.outboxEventRepository = outboxEventRepository;
        this.objectMapper = objectMapper;
        this.orderStockTopic = orderStockTopic;
    }

    /**
     * Lưu đồng thời CheckoutSaga, danh sách Order và OutboxEvent giữ kho trong cùng 1 DB transaction
     * (Transactional Outbox Pattern) để đảm bảo không bao giờ mất sự kiện gửi sang Kafka.
     */
    @Transactional
    public List<Order> start(CheckoutSaga saga, List<Order> orderDrafts) {
        Instant now = Instant.now();
        saga.setState(CheckoutSagaState.STARTED);
        saga.setCreatedAt(now);
        saga.setUpdatedAt(now);
        CheckoutSaga persistedSaga = sagaRepository.save(saga);
        List<Order> savedOrders = new ArrayList<>(orderDrafts.size());

        // Mỗi đơn hàng (theo từng shop) được lưu và tạo 1 OutboxEvent giữ kho riêng
        for (Order draft : orderDrafts) {
            Order order = orderRepository.save(draft);
            savedOrders.add(order);
            sagaOrderRepository.save(CheckoutSagaOrder.builder()
                    .sagaId(persistedSaga.getSagaId())
                    .orderId(order.getOrderId())
                    .stockReserved(false)
                    .voucherReserved(false)
                    .paymentCreated(false)
                    .paymentCompleted(false)
                    .build());
            enqueueStockReservation(persistedSaga, order, now);
        }

        // Chuyển trạng thái Saga sang STOCK_PENDING để chờ phản hồi giữ kho từ product-service
        persistedSaga.setState(CheckoutSagaState.STOCK_PENDING);
        persistedSaga.setUpdatedAt(Instant.now());
        sagaRepository.save(persistedSaga);
        return savedOrders;
    }

    /**
     * Ghi 1 OutboxEvent (type STOCK_RESERVATION_REQUESTED) cho đơn hàng để OutboxWorker đẩy lên Kafka.
     */
    private void enqueueStockReservation(CheckoutSaga saga, Order order, Instant now) {
        try {
            OrderEvent event = new OrderEvent(
                    order.getOrderId(),
                    order.getItems().stream()
                            .map(item ->
                                    new OrderEvent.Item(item.getProductId(), item.getVariantInfo(), item.getQuantity()))
                            .toList());
            outboxEventRepository.save(OutboxEvent.builder()
                    .aggregateType("ORDER")
                    .aggregateId(order.getOrderId())
                    .topic(orderStockTopic)
                    .type("STOCK_RESERVATION_REQUESTED")
                    .correlationId(saga.getCheckoutId())
                    .eventVersion(1)
                    .payload(objectMapper.writeValueAsString(event))
                    .sent(false)
                    .dead(false)
                    .createdAt(now)
                    .build());
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Cannot serialize stock reservation command", exception);
        }
    }
}
