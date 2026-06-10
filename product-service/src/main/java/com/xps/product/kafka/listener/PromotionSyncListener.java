package com.xps.product.kafka.listener;

import java.time.Instant;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.xps.product.entity.VariantPromotionMirror;
import com.xps.product.kafka.dto.PromotionSyncEvent;
import com.xps.product.repository.VariantPromotionMirrorRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionSyncListener {
    VariantPromotionMirrorRepository variantPromotionMirrorRepository;

    @KafkaListener(topics = "${app.kafka.topic.promotion-sync}", groupId = "${app.kafka.consumer.promotion-sync-group}")
    public void consume(PromotionSyncEvent message) {
        if ("DELETE".equalsIgnoreCase(message.getAction())) {
            variantPromotionMirrorRepository.deleteById(message.getPromotionItemId());
            return;
        }

        VariantPromotionMirror mirror = variantPromotionMirrorRepository
                .findById(message.getPromotionItemId())
                .orElse(new VariantPromotionMirror());
        mirror.setPromotionItemId(message.getPromotionItemId());
        mirror.setPromotionId(message.getPromotionId());
        mirror.setProductId(message.getProductId());
        mirror.setVariantId(message.getVariantId());
        mirror.setName(message.getName());
        mirror.setDescription(message.getDescription());
        mirror.setPromotionType(message.getPromotionType());
        mirror.setDiscountType(message.getDiscountType());
        mirror.setDiscountValue(message.getDiscountValue());
        mirror.setOriginalPrice(message.getOriginalPrice());
        mirror.setPromotionalPrice(message.getPromotionalPrice());
        mirror.setStockLimit(message.getStockLimit());
        mirror.setSoldQuantity(message.getSoldQuantity());
        mirror.setAvailableStock(message.getAvailableStock());
        mirror.setPerUserLimit(message.getPerUserLimit());
        mirror.setStartTime(message.getStartTime());
        mirror.setEndTime(message.getEndTime());
        mirror.setStatus(message.getStatus());
        mirror.setActive(message.getActive());
        mirror.setUpdatedAt(message.getOccurredAt() != null ? message.getOccurredAt() : Instant.now());
        variantPromotionMirrorRepository.save(mirror);
    }
}
