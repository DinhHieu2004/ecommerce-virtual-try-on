package com.xps.product.event;

import java.util.List;
import java.util.Map;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.product.dto.request.ProductRequest;
import com.xps.product.event.task.*;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class EventPublisher {

    KafkaTemplate<String, Object> kafkaTemplate;

    public void publishCreationTask(
            ProductRequest request,
            String productId,
            List<String> productImagesUrls,
            Map<String, String> variantImagesUrls) {
        kafkaTemplate.send(
                "product-creation-start-topic",
                ProductCreationTask.builder()
                        .productId(productId)
                        .request(request)
                        .productImagesUrls(productImagesUrls)
                        .variantImagesUrls(variantImagesUrls)
                        .build());
    }
}
