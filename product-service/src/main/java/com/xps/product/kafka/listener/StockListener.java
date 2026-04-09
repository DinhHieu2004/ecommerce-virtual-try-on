package com.xps.product.kafka.listener;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.dto.OrderEvent;
import com.xps.product.kafka.dto.StockResultEvent;
import com.xps.product.kafka.dto.StockStatus;
import com.xps.product.entity.ProcessedEvent;
import com.xps.product.kafka.producer.StockResultProducer;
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
    StockResultProducer stockResultProducer;
    ProcessedEventRepository processedEventRepository;

    @KafkaListener(topics = "${app.kafka.topic.order-stock}", groupId = "${app.kafka.consumer.stock-group}")
    public void handleOrderCreate(OrderEvent event) {
        if (processedEventRepository.existsByOrderId(event.orderId())) return;

        try {
            // Xử lý trừ kho nguyên khối
            boolean success = productVariantService.decreaseStockForOrder(event.items());

            // Lưu trạng thái đã xử lý trước khi gửi message phản hồi
            processedEventRepository.save(
                    ProcessedEvent.builder().orderId(event.orderId()).build());

            // Báo kết quả về Order Service
            stockResultProducer.publishStockResult(StockResultEvent.builder()
                    .orderId(event.orderId())
                    .status(success ? StockStatus.SUCCESS : StockStatus.OUT_OF_STOCK)
                    .build());

        } catch (Exception e) {
            log.error("System error processing order {}", event.orderId(), e);
            // Gửi kết quả FAILED để Order Service biết đường mà REJECT
            stockResultProducer.publishStockResult(StockResultEvent.builder()
                    .orderId(event.orderId())
                    .status(StockStatus.FAILED)
                    .build());
        }
    }
}
