package com.xps.order.kafka.consumer;

import java.time.Instant;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.event.dto.ProductPriceEvent;
import com.xps.order.entity.ProductPriceMirror;
import com.xps.order.repositories.ProductPriceMirrorRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@Slf4j
@RequiredArgsConstructor
public class ProductPriceConsumer {

    private final ProductPriceMirrorRepository priceMirrorRepository;

    @KafkaListener(
            topics = "${app.kafka.topic.product-price}",
            groupId = "${app.kafka.consumer.price-sync-group}")
    public void listenPriceChange(ProductPriceEvent event) {
        log.info("Received price sync event for variant: {}", event.getVariantId());

        try {
            // Sử dụng cơ chế "Upsert": Có thì update, chưa có thì insert
            ProductPriceMirror mirror =
                    priceMirrorRepository.findById(event.getVariantId()).orElse(new ProductPriceMirror());

            mirror.setVariantId(event.getVariantId());
            mirror.setPrice(event.getPrice());
            mirror.setUpdatedAt(Instant.now());

            priceMirrorRepository.save(mirror);

            log.info("Successfully mirrored price for variant: {}", event.getVariantId());
        } catch (Exception e) {
            log.error("Error processing price sync event", e);
        }
    }
}
