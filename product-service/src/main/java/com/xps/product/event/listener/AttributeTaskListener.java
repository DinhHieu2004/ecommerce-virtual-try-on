package com.xps.product.event.listener;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.product.event.task.AttributeTask;
import com.xps.product.service.ProductAttributeService;
import com.xps.product.service.ProductProgressService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AttributeTaskListener {

    ProductAttributeService attributeService;
    ProductProgressService progressService;

    @KafkaListener(topics = "product-attributes", groupId = "product-service-group")
    public void handleAttributeTask(AttributeTask attributeTask) {
        attributeService.createAttributes(attributeTask.getProductId(), attributeTask.getAttributes());
        progressService.markAttributesDone(attributeTask.getProductId());
    }
}
