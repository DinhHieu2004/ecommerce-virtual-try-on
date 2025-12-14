package com.xps.product.event.listener;

import com.xps.product.event.task.ShippingTask;
import com.xps.product.event.task.VariantTask;
import com.xps.product.service.ProductProgressService;
import com.xps.product.service.ProductShippingService;
import com.xps.product.service.ProductVariantService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;


@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ShippingTaskListener {

    ProductShippingService productShippingService;
    ProductProgressService progressService;

    @KafkaListener(topics = "product-shipping", groupId = "product-service-group")
    public void handleShippingTask(ShippingTask shippingTask) {
        productShippingService.createShipping(shippingTask.getProductId(), shippingTask.getShipping());
        progressService.markShippingDone(shippingTask.getProductId());
    }
}