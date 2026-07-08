package com.xps.marketing.kafka.consumer;

import java.time.Instant;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.xps.marketing.entity.FlashSalePurchase;
import com.xps.marketing.entity.FlashSalePurchaseStatus;
import com.xps.marketing.entity.PromotionItem;
import com.xps.marketing.exception.AppException;
import com.xps.marketing.exception.ErrorCode;
import com.xps.marketing.kafka.dto.FlashSalePurchaseEvent;
import com.xps.marketing.repository.FlashSalePurchaseRepository;
import com.xps.marketing.repository.PromotionItemRepository;
import com.xps.marketing.service.PromotionSyncOutboxService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class FlashSalePurchaseConsumer {
    FlashSalePurchaseRepository flashSalePurchaseRepository;
    PromotionItemRepository promotionItemRepository;
    PromotionSyncOutboxService promotionSyncOutboxService;

    @KafkaListener(
            topics = "${app.kafka.topic.flash-sale-purchase}",
            groupId = "${app.kafka.consumer.flash-sale-group}")
    @Transactional
    public void consume(FlashSalePurchaseEvent message) {
        FlashSalePurchase purchase = flashSalePurchaseRepository
                .findById(message.getPurchaseId())
                .orElseThrow(() -> new AppException(ErrorCode.FLASH_SALE_PURCHASE_NOT_FOUND));

        if (purchase.getStatus() == FlashSalePurchaseStatus.CONFIRMED) {
            return;
        }

        try {
            PromotionItem item = promotionItemRepository
                    .findById(message.getPromotionItemId())
                    .orElseThrow(() -> new AppException(ErrorCode.PROMOTION_ITEM_NOT_FOUND));
            item.setSoldQuantity(item.getSoldQuantity() + message.getQuantity());
            promotionItemRepository.save(item);
            promotionSyncOutboxService.enqueuePromotionItemSnapshot(item);

            purchase.setStatus(FlashSalePurchaseStatus.CONFIRMED);
            purchase.setProcessedAt(Instant.now());
            flashSalePurchaseRepository.save(purchase);
        } catch (Exception exception) {
            log.error("Flash sale purchase processing failed: {}", message.getPurchaseId(), exception);
            purchase.setStatus(FlashSalePurchaseStatus.FAILED);
            purchase.setFailureReason(exception.getMessage());
            purchase.setProcessedAt(Instant.now());
            flashSalePurchaseRepository.save(purchase);
        }
    }
}
