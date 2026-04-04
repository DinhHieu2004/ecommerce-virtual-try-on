package com.xps.product.kafka.producer;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.product.dto.request.ProductRequest;
import com.xps.product.event.task.ProductCreationTask;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
public class ProductCreationTaskProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String productCreationStartTopic;

    public ProductCreationTaskProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            @Value("${app.kafka.topic.product-creation-start}") String productCreationStartTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.productCreationStartTopic = productCreationStartTopic;
    }

    public void publishCreationTask(
            ProductRequest request,
            String productId,
            List<String> productImagesUrls,
            Map<String, String> variantImagesUrls) {
        kafkaTemplate.send(
                productCreationStartTopic,
                ProductCreationTask.builder()
                        .productId(productId)
                        .request(request)
                        .productImagesUrls(productImagesUrls)
                        .variantImagesUrls(variantImagesUrls)
                        .build());
    }
}
