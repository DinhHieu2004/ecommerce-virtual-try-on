package com.xps.product.kafka.listener;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.task.AttributeTask;
import com.xps.product.service.ProductAttributeService;
import com.xps.product.service.ProductCreationTaskExecutionService;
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
    ProductCreationTaskExecutionService taskExecutionService;

    @KafkaListener(topics = "product-attributes", groupId = "product-service-group")
    public void handleAttributeTask(AttributeTask attributeTask) {
        taskExecutionService.execute(attributeTask.getProductId(), "ATTRIBUTES", () -> {
            attributeService.createAttributes(attributeTask.getProductId(), attributeTask.getAttributes());
            progressService.markAttributesDone(attributeTask.getProductId());
        });
    }
}
