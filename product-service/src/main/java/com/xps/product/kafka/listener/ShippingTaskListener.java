package com.xps.product.kafka.listener;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.task.ShippingTask;
import com.xps.product.service.ProductCreationTaskExecutionService;
import com.xps.product.service.ProductProgressService;
import com.xps.product.service.ProductShippingService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ShippingTaskListener {

    ProductShippingService productShippingService;
    ProductProgressService progressService;
    ProductCreationTaskExecutionService taskExecutionService;

    @KafkaListener(topics = "product-shipping", groupId = "product-service-group")
    public void handleShippingTask(ShippingTask shippingTask) {
        taskExecutionService.execute(shippingTask.getProductId(), "SHIPPING", () -> {
            productShippingService.createShipping(shippingTask.getProductId(), shippingTask.getShipping());
            progressService.markShippingDone(shippingTask.getProductId());
        });
    }
}
