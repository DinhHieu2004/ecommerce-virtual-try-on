package com.xps.order.kafka.consumer;

import static com.xps.event.dto.StockStatus.OUT_OF_STOCK;
import static com.xps.event.dto.StockStatus.SUCCESS;
import static com.xps.order.entity.OrderStatus.REJECTED;

import jakarta.transaction.Transactional;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import com.xps.event.dto.StockResultEvent;
import com.xps.order.entity.Order;
import com.xps.order.entity.OrderStatus;
import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;
import com.xps.order.repositories.OrderRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class StockResultConsumer {
    OrderRepository orderRepository;

    @KafkaListener(
            topics = "${app.kafka.topic.stock-result}",
            groupId = "${app.kafka.consumer.order-group}")
    @Transactional
    public void handleStockResult(StockResultEvent event) {
        Order order = orderRepository
                .findById(event.orderId())
                .orElseThrow(() -> new AppException(ErrorCode.CANNOT_SEND_EMAIL));

        if (event.status() == OUT_OF_STOCK) {
            order.setStatus(REJECTED);
        } else if (event.status() == SUCCESS && order.getStatus() != REJECTED) {
            order.setStatus(OrderStatus.CONFIRMED);
        }
        orderRepository.save(order);
    }
}
