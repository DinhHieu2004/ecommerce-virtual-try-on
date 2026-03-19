package com.xps.product.event.listener;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.event.dto.OrderEvent;
import com.xps.event.dto.StockResultEvent;
import com.xps.event.dto.StockStatus;
import com.xps.product.entity.ProcessedEvent;
import com.xps.product.repository.ProcessedEventRepository;
import com.xps.product.service.ProductVariantService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class StockListener {
    ProductVariantService productVariantService;
    KafkaTemplate<String, Object> kafkaTemplate;
    ProcessedEventRepository processedEventRepository;

    @KafkaListener(topics = "stock-order-topic", groupId = "stock-group")
    public void handleOrderCreate(OrderEvent event) {
        if (processedEventRepository.existsByOrderId(event.orderId())) return;

        try {
            // Xử lý trừ kho nguyên khối
            boolean success = productVariantService.decreaseStockForOrder(event.items());

            // Lưu trạng thái đã xử lý trước khi gửi message phản hồi
            processedEventRepository.save(
                    ProcessedEvent.builder().orderId(event.orderId()).build());

            // Báo kết quả về Order Service
            kafkaTemplate.send(
                    "stock-result-topic",
                    event.orderId(),
                    StockResultEvent.builder()
                            .orderId(event.orderId())
                            .status(success ? StockStatus.SUCCESS : StockStatus.OUT_OF_STOCK)
                            .build());

        } catch (Exception e) {
            log.error("System error processing order {}", event.orderId(), e);
            // Gửi kết quả FAILED để Order Service biết đường mà REJECT
            kafkaTemplate.send(
                    "stock-result-topic",
                    event.orderId(),
                    StockResultEvent.builder()
                            .orderId(event.orderId())
                            .status(StockStatus.FAILED)
                            .build());
        }
    }
}
