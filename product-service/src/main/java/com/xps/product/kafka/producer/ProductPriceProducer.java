package com.xps.product.kafka.producer;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import com.xps.product.kafka.dto.ProductPriceEvent;

@Component
public class ProductPriceProducer {

    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final String productPriceTopic;

    public ProductPriceProducer(
            KafkaTemplate<String, Object> kafkaTemplate,
            @Value("${app.kafka.topic.product-price}") String productPriceTopic) {
        this.kafkaTemplate = kafkaTemplate;
        this.productPriceTopic = productPriceTopic;
    }

    public void publishPriceSync(ProductPriceEvent event) {
        kafkaTemplate.send(productPriceTopic, event.getVariantId(), event);
    }
}
