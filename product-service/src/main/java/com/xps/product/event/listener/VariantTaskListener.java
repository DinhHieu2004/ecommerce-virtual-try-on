package com.xps.product.event.listener;

import com.xps.product.event.task.AttributeTask;
import com.xps.product.event.task.VariantTask;
import com.xps.product.service.ProductAttributeService;
import com.xps.product.service.ProductProgressService;
import com.xps.product.service.ProductVariantService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;


@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class VariantTaskListener {

    ProductVariantService variantService;
    ProductProgressService progressService;

    @KafkaListener(topics = "product-variants", groupId = "product-service-group")
    public void handleAttributeTask(VariantTask variantTask) {
        variantService.createVariants(variantTask.getProductId(), variantTask.getVariants(), variantTask.getVariantImages());
        progressService.markVariantsDone(variantTask.getProductId());
    }
}