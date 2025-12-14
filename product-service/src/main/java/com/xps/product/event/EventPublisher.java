package com.xps.product.event;

import com.xps.product.event.task.*;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.product.Entity.Product;
import com.xps.product.dto.request.ProductRequest;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class EventPublisher {

    KafkaTemplate<String, Object> kafkaTemplate;

public void publishCreationTask(
                                 ProductRequest request,
                                 String productId,
                                 List<String> productImagesUrls,
                                 Map<String, String> variantImagesUrls
) {
    kafkaTemplate.send("product-creation-start-topic",
            ProductCreationTask.builder()
                    .productId(productId)
                    .request(request)
                    .productImagesUrls(productImagesUrls)
                    .variantImagesUrls(variantImagesUrls)
                    .build()
    );
    }
}