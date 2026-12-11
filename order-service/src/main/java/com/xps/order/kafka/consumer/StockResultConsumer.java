package com.xps.order.kafka.consumer;

import static com.xps.order.entity.OrderStatus.REJECTED;
import static com.xps.order.kafka.dto.StockStatus.FAILED;
import static com.xps.order.kafka.dto.StockStatus.OUT_OF_STOCK;
import static com.xps.order.kafka.dto.StockStatus.PRODUCT_NOT_FOUND;
import static com.xps.order.kafka.dto.StockStatus.SUCCESS;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import com.xps.order.entity.Order;
import com.xps.order.entity.OrderStatus;
import com.xps.order.exception.AppException;
import com.xps.order.exception.ErrorCode;
import com.xps.order.kafka.dto.StockResultEvent;
import com.xps.order.repositories.OrderRepository;
import com.xps.order.services.OrderLifecycleService;
import com.xps.order.services.checkout.CheckoutSagaCoordinator;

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
    OrderLifecycleService orderLifecycleService;
    CheckoutSagaCoordinator checkoutSagaCoordinator;

    /**
     * Nhận kết quả giữ kho (StockResultEvent) từ product-service trả về qua Kafka
     * và chuyển cho CheckoutSagaCoordinator để gom kết quả và điều phối bước tiếp theo.
     */
    @KafkaListener(topics = "${app.kafka.topic.stock-result}", groupId = "${app.kafka.consumer.order-group}")
    public void handleStockResult(StockResultEvent event) {
        if (checkoutSagaCoordinator.handleStockResult(
                event.orderId(), event.status() == SUCCESS, event.status().name())) {
            return;
        }
        Order order = orderRepository
                .findById(event.orderId())
                .orElseThrow(() -> new AppException(ErrorCode.CANNOT_SEND_EMAIL));

        if (order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.CREATED) {
            log.info("Ignoring late stock result for order {} in status {}", order.getOrderId(), order.getStatus());
            return;
        }

        if (event.status() == OUT_OF_STOCK || event.status() == PRODUCT_NOT_FOUND || event.status() == FAILED) {
            order.setStatus(REJECTED);
            orderRepository.save(order);
        } else if (event.status() == SUCCESS) {
            order.setStatus(OrderStatus.CONFIRMED);
            orderLifecycleService.saveConfirmedOrder(order);
        }
    }
}
