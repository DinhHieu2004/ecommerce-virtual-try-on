package com.xps.order.services;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

import jakarta.transaction.Transactional;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.event.dto.OrderEvent;
import com.xps.order.dto.requests.OrderItemRequest;
import com.xps.order.dto.requests.OrderRequest;
import com.xps.order.dto.responses.OrderResponse;
import com.xps.order.entity.Order;
import com.xps.order.entity.OrderItem;
import com.xps.order.entity.OrderStatus;
import com.xps.order.entity.OutboxEvent;
import com.xps.order.mappers.OrderItemMapper;
import com.xps.order.mappers.OrderMapper;
import com.xps.order.repositories.OrderItemRepository;
import com.xps.order.repositories.OrderRepository;
import com.xps.order.repositories.OutboxEventRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class OrderService {

    OrderRepository orderRepository;
    OrderItemRepository orderItemRepository;
    OrderMapper orderMapper;
    OrderItemMapper orderItemMapper;
    KafkaTemplate<String, Object> kafkaTemplate;
    OutboxEventRepository outboxEventRepository;
    ObjectMapper objectMapper;

    @Transactional
    public List<OrderResponse> createOrder(OrderRequest request) throws Exception {
        List<OrderItemRequest> items = request.getItems() != null ? request.getItems() : Collections.emptyList();
        Map<String, List<OrderItemRequest>> grouped = new LinkedHashMap<>();

        // Gom nhóm item theo shopId
        for (OrderItemRequest item : items) {
            String shopId = (item.getShopId() == null || item.getShopId().isBlank())
                    ? UUID.randomUUID().toString()
                    : item.getShopId();
            grouped.computeIfAbsent(shopId, k -> new ArrayList<>()).add(item);
        }

        List<OrderResponse> responses = new ArrayList<>();

        for (Map.Entry<String, List<OrderItemRequest>> entry : grouped.entrySet()) {
            final String shopId = entry.getKey();
            // 1. Lưu Order (nhớ set createdAt để response không bị null)
            Order order = orderRepository.save(Order.builder()
                    .status(OrderStatus.PENDING)
                    .createdAt(Instant.now())
                    .build());
            final Order orderRef = order;

            // 2. Chuyển đổi và Lưu OrderItem
            List<OrderItem> itemsEntity = entry.getValue().stream()
                    .map(ir -> {
                        OrderItem.OrderItemBuilder b = OrderItem.builder()
                                .order(orderRef)
                                .productId(ir.getProductId())
                                .variantInfo(ir.getVariantId())
                                .quantity(ir.getQuantity())
                                .shopId(shopId);

                        // Use product info provided in request (frontend / FE) to populate fields
                        if (ir.getProductName() != null) b.productName(ir.getProductName());
                        if (ir.getProductImage() != null) b.productImage(ir.getProductImage());
                        if (ir.getUnitPrice() != null) b.unitPrice(ir.getUnitPrice());
                        if (ir.getSkuCode() != null) b.skuCode(ir.getSkuCode());

                        OrderItem oi = b.build();

                        // compute subtotal if unit price available
                        try {
                            if (oi.getUnitPrice() != null && oi.getQuantity() != null) {
                                oi.setSubtotal(
                                        oi.getUnitPrice().multiply(java.math.BigDecimal.valueOf(oi.getQuantity())));
                            }
                        } catch (Exception e) {
                            // ignore arithmetic errors
                        }

                        return oi;
                    })
                    .collect(Collectors.toList());

            List<OrderItem> savedItems = orderItemRepository.saveAll(itemsEntity);

            // Compute order totals (sum of subtotals), discount ignored for now
            java.math.BigDecimal total = savedItems.stream()
                    .map(i -> i.getSubtotal() == null ? java.math.BigDecimal.ZERO : i.getSubtotal())
                    .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);

            order.setTotalAmount(total);
            order.setTotalPrice(total);
            order = orderRepository.save(order);

            OrderEvent fullEvent = OrderEvent.builder()
                    .orderId(order.getOrderId())
                    .items(itemsEntity.stream()
                            .map(i -> new OrderEvent.Item(i.getProductId(), i.getVariantInfo(), i.getQuantity()))
                            .toList())
                    .build();

            // 4. Lưu vào Outbox
            outboxEventRepository.save(OutboxEvent.builder()
                    .aggregateType("ORDER")
                    .aggregateId(order.getOrderId())
                    .type("ORDER_CREATED")
                    .payload(objectMapper.writeValueAsString(fullEvent))
                    .sent(false)
                    .createdAt(Instant.now())
                    .build());

            // Map saved items to response objects
            java.util.List<com.xps.order.dto.responses.OrderItemResponse> itemResponses =
                    savedItems.stream().map(orderItemMapper::toItemResponse).collect(Collectors.toList());

            responses.add(OrderResponse.builder()
                    .orderId(order.getOrderId())
                    .createdAt(order.getCreatedAt())
                    .items(itemResponses)
                    .totalAmount(order.getTotalAmount())
                    .totalPrice(order.getTotalPrice())
                    .status(order.getStatus() != null ? order.getStatus().name() : null)
                    .build());
        }
        return responses;
    }

    public Optional<OrderResponse> updateOrder(String id, OrderRequest request) {
        Optional<Order> existing = orderRepository.findById(id);
        if (existing.isEmpty()) return Optional.empty();

        Order order = existing.get();
        orderMapper.updateEntityFromRequest(order, request);
        order = orderRepository.save(order);
        return Optional.of(orderMapper.toResponse(order));
    }
}
