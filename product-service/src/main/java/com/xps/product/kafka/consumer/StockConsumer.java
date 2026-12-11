package com.xps.product.kafka.consumer;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.product.exception.AppException;
import com.xps.product.kafka.dto.OrderEvent;
import com.xps.product.kafka.dto.StockResultEvent;
import com.xps.product.kafka.dto.StockStatus;
import com.xps.product.kafka.producer.StockResultProducer;
import com.xps.product.service.StockReservationService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class StockConsumer {
    StockReservationService stockReservationService;
    StockResultProducer stockResultProducer;

    /**
     * Nhận yêu cầu giữ tồn kho cho từng đơn hàng từ order-service qua Kafka,
     * thực hiện trừ kho an toàn và gửi StockResultEvent (SUCCESS / OUT_OF_STOCK / ...) trả về.
     */
    @KafkaListener(topics = "${app.kafka.topic.order-stock}", groupId = "${app.kafka.consumer.stock-group}")
    public void handleOrderCreate(OrderEvent event) {
        try {
            stockReservationService.reserve(event.orderId(), event.items());
            stockResultProducer.publishStockResult(StockResultEvent.builder()
                    .orderId(event.orderId())
                    .status(StockStatus.SUCCESS)
                    .build());
        } catch (AppException appException) {
            StockStatus status =
                    switch (appException.getErrorCode()) {
                        case STOCK_NOT_ENOUGH -> StockStatus.OUT_OF_STOCK;
                        case VARIANT_NOT_FOUND, PRODUCT_NOT_FOUND -> StockStatus.PRODUCT_NOT_FOUND;
                        default -> StockStatus.FAILED;
                    };

            stockResultProducer.publishStockResult(StockResultEvent.builder()
                    .orderId(event.orderId())
                    .status(status)
                    .build());
        } catch (Exception exception) {
            log.error("System error processing order {}", event.orderId(), exception);
            throw exception;
        }
    }
}
