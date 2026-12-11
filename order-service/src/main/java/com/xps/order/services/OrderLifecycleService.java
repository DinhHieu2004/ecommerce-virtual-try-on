package com.xps.order.services;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.order.entity.Order;
import com.xps.order.entity.OrderStatus;
import com.xps.order.kafka.dto.OrderLifecycleEvent;
import com.xps.order.repositories.OrderRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OrderLifecycleService {
    private final OrderRepository orderRepository;
    private final OrderEventOutboxService outboxService;

    @Transactional
    public Order saveConfirmedOrder(Order order) {
        return saveConfirmedOrderAndEnqueue(order);
    }

    @Transactional
    public List<Order> saveConfirmedOrders(List<Order> orders) {
        List<Order> savedOrders = new ArrayList<>(orders.size());
        for (Order order : orders) {
            savedOrders.add(saveConfirmedOrderAndEnqueue(order));
        }
        return savedOrders;
    }

    /**
     * Enqueue a lifecycle event cho order đã được save trong cùng transaction.
     * Phải được gọi trong cùng @Transactional với orderRepository.save(order)
     * để order và outbox commit/rollback cùng nhau.
     */
    public void enqueueLifecycle(Order order, String eventType) {
        List<OrderLifecycleEvent.PurchasedItem> items = order.getItems() != null
                ? order.getItems().stream()
                        .map(item -> new OrderLifecycleEvent.PurchasedItem(
                                item.getProductId(), item.getVariantInfo(), item.getQuantity()))
                        .toList()
                : List.of();

        outboxService.enqueueLifecycle(new OrderLifecycleEvent(
                OrderEventOutboxService.newEventId(),
                eventType,
                1,
                order.getOrderId(),
                order.getCheckoutKey(),
                order.getUserId(),
                order.getShopId(),
                order.getRecipientEmail(),
                order.getStatus().name(),
                order.getTotalPrice(),
                items,
                Instant.now()));
    }

    /**
     * Lưu đơn ở trạng thái CONFIRMED và ghi OutboxEvent ORDER_CONFIRMED trong cùng 1 transaction
     * để cart-service xóa giỏ hàng và notification-service gửi email thông báo.
     */
    private Order saveConfirmedOrderAndEnqueue(Order order) {
        if (order.getStatus() != OrderStatus.CONFIRMED) {
            throw new IllegalArgumentException("Order must be CONFIRMED before publishing ORDER_CONFIRMED");
        }

        Order savedOrder = orderRepository.save(order);
        enqueueLifecycle(savedOrder, "ORDER_CONFIRMED");
        return savedOrder;
    }
}
