package com.xps.marketing.service;

import java.time.Instant;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xps.marketing.entity.OutboxEvent;
import com.xps.marketing.entity.Promotion;
import com.xps.marketing.entity.PromotionItem;
import com.xps.marketing.entity.PromotionStatus;
import com.xps.marketing.entity.PromotionType;
import com.xps.marketing.kafka.dto.PromotionSyncEvent;
import com.xps.marketing.repository.OutboxEventRepository;
import com.xps.marketing.repository.PromotionRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionSyncOutboxService {
    static final String AGGREGATE_TYPE = "PROMOTION";
    static final String EVENT_TYPE = "PROMOTION_SYNC";
    static final String ACTION_UPSERT = "UPSERT";
    static final String ACTION_DELETE = "DELETE";

    OutboxEventRepository outboxEventRepository;
    PromotionRepository promotionRepository;
    ObjectMapper objectMapper;

    @Transactional
    public void enqueuePromotionSnapshot(String promotionId) {
        promotionRepository.findWithItemsByPromotionId(promotionId).ifPresent(this::enqueuePromotionSnapshot);
    }

    @Transactional
    public void enqueuePromotionSnapshot(Promotion promotion) {
        for (PromotionItem item : promotion.getItems()) {
            saveMessage(toMessage(promotion, item, ACTION_UPSERT));
        }
    }

    @Transactional
    public void enqueuePromotionDelete(Promotion promotion) {
        for (PromotionItem item : promotion.getItems()) {
            saveMessage(toMessage(promotion, item, ACTION_DELETE));
        }
    }

    @Transactional
    public void enqueuePromotionDelete(List<PromotionItem> items) {
        for (PromotionItem item : items) {
            saveMessage(toMessage(item.getPromotion(), item, ACTION_DELETE));
        }
    }

    @Transactional
    public void enqueuePromotionItemSnapshot(PromotionItem item) {
        saveMessage(toMessage(item.getPromotion(), item, ACTION_UPSERT));
    }

    @Transactional
    public void enqueueFullSnapshot() {
        promotionRepository.findAllWithItems().forEach(this::enqueuePromotionSnapshot);
    }

    private PromotionSyncEvent toMessage(Promotion promotion, PromotionItem item, String action) {
        Instant occurredAt = Instant.now();
        Integer availableStock = item.getStockLimit() == null
                ? null
                : Math.max(item.getStockLimit() - defaultInt(item.getSoldQuantity()), 0);

        return PromotionSyncEvent.builder()
                .eventId(promotion.getPromotionId() + ":" + item.getPromotionItemId() + ":" + action + ":"
                        + occurredAt.toEpochMilli())
                .action(action)
                .occurredAt(occurredAt)
                .promotionId(promotion.getPromotionId())
                .promotionItemId(item.getPromotionItemId())
                .productId(item.getProductId())
                .variantId(item.getVariantId())
                .name(promotion.getName())
                .description(promotion.getDescription())
                .promotionType(promotion.getType().name())
                .discountType(promotion.getDiscountType().name())
                .discountValue(promotion.getDiscountValue())
                .originalPrice(item.getOriginalPrice())
                .promotionalPrice(item.getPromotionalPrice())
                .stockLimit(item.getStockLimit())
                .soldQuantity(item.getSoldQuantity())
                .availableStock(availableStock)
                .perUserLimit(promotion.getPerUserLimit())
                .startTime(promotion.getStartTime())
                .endTime(promotion.getEndTime())
                .status(promotion.getStatus().name())
                .active(isActive(promotion, availableStock))
                .build();
    }

    private boolean isActive(Promotion promotion, Integer availableStock) {
        if (promotion.getStatus() != PromotionStatus.ACTIVE) {
            return false;
        }
        if (promotion.getType() == PromotionType.FLASH_SALE) {
            return availableStock != null && availableStock > 0;
        }
        return true;
    }

    private int defaultInt(Integer value) {
        return value == null ? 0 : value;
    }

    private void saveMessage(PromotionSyncEvent message) {
        try {
            outboxEventRepository.save(OutboxEvent.builder()
                    .aggregateType(AGGREGATE_TYPE)
                    .aggregateId(message.getPromotionId())
                    .type(EVENT_TYPE)
                    .payload(objectMapper.writeValueAsString(message))
                    .sent(false)
                    .createdAt(Instant.now())
                    .build());
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Cannot serialize promotion sync message", exception);
        }
    }
}
