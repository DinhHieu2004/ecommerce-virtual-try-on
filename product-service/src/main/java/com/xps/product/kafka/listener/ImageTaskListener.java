package com.xps.product.kafka.listener;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.task.ImageTask;
import com.xps.product.service.ProductImageService;
import com.xps.product.service.ProductProgressService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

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
