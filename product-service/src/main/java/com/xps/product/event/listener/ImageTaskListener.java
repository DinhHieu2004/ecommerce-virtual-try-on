package com.xps.product.event.listener;

import com.xps.product.event.task.ImageTask;
import com.xps.product.event.task.VariantTask;
import com.xps.product.service.ProductImageService;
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
public class ImageTaskListener {

    ProductImageService productImageService;
    ProductProgressService progressService;

    @KafkaListener(topics = "product-images", groupId = "product-service-group")
    public void handleImageTask(ImageTask imageTask) {
        productImageService.createProductImages(imageTask.getProductId(), imageTask.getImages());
        progressService.markImagesDone(imageTask.getProductId());
    }
}