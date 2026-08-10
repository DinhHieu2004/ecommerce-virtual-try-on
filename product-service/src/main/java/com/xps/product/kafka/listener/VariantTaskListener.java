package com.xps.product.kafka.listener;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.task.VariantTask;
import com.xps.product.service.ProductCreationTaskExecutionService;
import com.xps.product.service.ProductProgressService;
import com.xps.product.service.ProductVariantService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class VariantTaskListener {

    ProductVariantService variantService;
    ProductProgressService progressService;
    ProductCreationTaskExecutionService taskExecutionService;

    @KafkaListener(topics = "product-variants", groupId = "product-service-group")
    public void handleAttributeTask(VariantTask variantTask) {
        taskExecutionService.execute(variantTask.getProductId(), "VARIANTS", () -> {
            variantService.createVariants(
                    variantTask.getProductId(), variantTask.getVariants(), variantTask.getVariantImages());
            progressService.markVariantsDone(variantTask.getProductId());
        });
    }
}
