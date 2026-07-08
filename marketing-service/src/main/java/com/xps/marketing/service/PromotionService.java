package com.xps.marketing.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.xps.marketing.dto.request.PromotionItemRequest;
import com.xps.marketing.dto.request.PromotionUpsertRequest;
import com.xps.marketing.dto.response.PromotionResponse;
import com.xps.marketing.entity.DiscountType;
import com.xps.marketing.entity.Promotion;
import com.xps.marketing.entity.PromotionItem;
import com.xps.marketing.entity.PromotionStatus;
import com.xps.marketing.entity.PromotionType;
import com.xps.marketing.exception.AppException;
import com.xps.marketing.exception.ErrorCode;
import com.xps.marketing.repository.PromotionRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionService {
    PromotionRepository promotionRepository;
    PromotionMapper promotionMapper;
    PromotionSyncOutboxService promotionSyncOutboxService;

    @Transactional
    public PromotionResponse createPromotion(PromotionUpsertRequest request) {
        Promotion promotion = new Promotion();
        applyRequest(promotion, request);
        Promotion savedPromotion = promotionRepository.save(promotion);
        promotionSyncOutboxService.enqueuePromotionSnapshot(savedPromotion);
        return promotionMapper.toResponse(savedPromotion);
    }

    @Transactional
    public PromotionResponse updatePromotion(String promotionId, PromotionUpsertRequest request) {
        Promotion promotion = promotionRepository
                .findWithItemsByPromotionId(promotionId)
                .orElseThrow(() -> new AppException(ErrorCode.PROMOTION_NOT_FOUND));
        List<PromotionItem> previousItems = new ArrayList<>(promotion.getItems());
        applyRequest(promotion, request);
        Promotion savedPromotion = promotionRepository.save(promotion);
        promotionSyncOutboxService.enqueuePromotionDelete(previousItems);
        promotionSyncOutboxService.enqueuePromotionSnapshot(savedPromotion);
        return promotionMapper.toResponse(savedPromotion);
    }

    @Transactional
    public void deletePromotion(String promotionId) {
        Promotion promotion = promotionRepository
                .findWithItemsByPromotionId(promotionId)
                .orElseThrow(() -> new AppException(ErrorCode.PROMOTION_NOT_FOUND));
        promotionSyncOutboxService.enqueuePromotionDelete(promotion);
        promotionRepository.delete(promotion);
    }

    public PromotionResponse getPromotion(String promotionId) {
        return promotionMapper.toResponse(promotionRepository
                .findWithItemsByPromotionId(promotionId)
                .orElseThrow(() -> new AppException(ErrorCode.PROMOTION_NOT_FOUND)));
    }

    public List<PromotionResponse> listPromotions(PromotionType type, PromotionStatus status) {
        List<Promotion> promotions;
        if (type != null && status != null) {
            promotions = promotionRepository.findByTypeAndStatus(type, status);
        } else if (type != null) {
            promotions = promotionRepository.findByType(type);
        } else if (status != null) {
            promotions = promotionRepository.findByStatus(status);
        } else {
            promotions = promotionRepository.findAll();
        }

        return promotions.stream()
                .sorted(Comparator.comparing(Promotion::getCreatedAt).reversed())
                .map(promotionMapper::toResponse)
                .toList();
    }

    public List<PromotionResponse> getActivePromotions() {
        return promotionRepository.findActivePromotions(Instant.now()).stream()
                .map(promotionMapper::toResponse)
                .toList();
    }

    @Transactional
    public PromotionResponse activatePromotion(String promotionId) {
        Promotion promotion = promotionRepository
                .findWithItemsByPromotionId(promotionId)
                .orElseThrow(() -> new AppException(ErrorCode.PROMOTION_NOT_FOUND));
        promotion.setStatus(resolveStatus(promotion.getStartTime(), promotion.getEndTime(), Instant.now()));
        Promotion savedPromotion = promotionRepository.save(promotion);
        promotionSyncOutboxService.enqueuePromotionSnapshot(savedPromotion);
        return promotionMapper.toResponse(savedPromotion);
    }

    @Transactional
    public PromotionResponse deactivatePromotion(String promotionId) {
        Promotion promotion = promotionRepository
                .findWithItemsByPromotionId(promotionId)
                .orElseThrow(() -> new AppException(ErrorCode.PROMOTION_NOT_FOUND));
        promotion.setStatus(PromotionStatus.DISABLED);
        Promotion savedPromotion = promotionRepository.save(promotion);
        promotionSyncOutboxService.enqueuePromotionSnapshot(savedPromotion);
        return promotionMapper.toResponse(savedPromotion);
    }

    public List<Promotion> getActiveNormalPromotionsForVariants(Set<String> variantIds) {
        Instant now = Instant.now();
        return promotionRepository.findActivePromotions(now).stream()
                .filter(promotion -> promotion.getType() == PromotionType.NORMAL)
                .filter(promotion ->
                        promotion.getItems().stream().anyMatch(item -> variantIds.contains(item.getVariantId())))
                .toList();
    }

    public List<Promotion> getBestActivePromotionsForVariants(Set<String> variantIds) {
        Instant now = Instant.now();
        return promotionRepository.findActivePromotions(now).stream()
                .filter(promotion ->
                        promotion.getItems().stream().anyMatch(item -> variantIds.contains(item.getVariantId())))
                .map(promotion -> {
                    List<PromotionItem> filteredItems = promotion.getItems().stream()
                            .filter(item -> variantIds.contains(item.getVariantId()))
                            .filter(item ->
                                    promotion.getType() != PromotionType.FLASH_SALE || hasRemainingFlashSaleStock(item))
                            .toList();

                    if (filteredItems.isEmpty()) {
                        return null;
                    }

                    Promotion copy = new Promotion();
                    copy.setPromotionId(promotion.getPromotionId());
                    copy.setName(promotion.getName());
                    copy.setDescription(promotion.getDescription());
                    copy.setType(promotion.getType());
                    copy.setDiscountType(promotion.getDiscountType());
                    copy.setDiscountValue(promotion.getDiscountValue());
                    copy.setStartTime(promotion.getStartTime());
                    copy.setEndTime(promotion.getEndTime());
                    copy.setPerUserLimit(promotion.getPerUserLimit());
                    copy.setStatus(promotion.getStatus());
                    copy.setFlashSalePreloaded(promotion.isFlashSalePreloaded());
                    copy.getItems().addAll(filteredItems);
                    return copy;
                })
                .filter(java.util.Objects::nonNull)
                .toList();
    }

    private void applyRequest(Promotion promotion, PromotionUpsertRequest request) {
        validateRequest(request);

        promotion.setName(request.getName());
        promotion.setDescription(request.getDescription());
        promotion.setType(request.getType());
        promotion.setDiscountType(request.getDiscountType());
        promotion.setDiscountValue(request.getDiscountValue().setScale(2, RoundingMode.HALF_UP));
        promotion.setStartTime(request.getStartTime());
        promotion.setEndTime(request.getEndTime());
        promotion.setPerUserLimit(defaultPerUserLimit(request.getPerUserLimit()));
        promotion.setStatus(resolveStatus(request.getStartTime(), request.getEndTime(), Instant.now()));
        promotion.setFlashSalePreloaded(false);

        List<PromotionItem> replacementItems = new ArrayList<>();
        for (PromotionItemRequest itemRequest : request.getItems()) {
            BigDecimal originalPrice = itemRequest.getOriginalPrice().setScale(2, RoundingMode.HALF_UP);
            BigDecimal promotionalPrice =
                    calculatePromotionalPrice(originalPrice, request.getDiscountType(), request.getDiscountValue());

            PromotionItem item = PromotionItem.builder()
                    .promotion(promotion)
                    .productId(itemRequest.getProductId())
                    .variantId(itemRequest.getVariantId())
                    .originalPrice(originalPrice)
                    .promotionalPrice(promotionalPrice)
                    .stockLimit(itemRequest.getStockLimit())
                    .soldQuantity(0)
                    .build();
            replacementItems.add(item);
        }

        promotion.getItems().clear();
        promotion.getItems().addAll(replacementItems);
    }

    static BigDecimal calculatePromotionalPrice(
            BigDecimal originalPrice, DiscountType discountType, BigDecimal discountValue) {
        BigDecimal discounted;
        if (discountType == DiscountType.PERCENTAGE) {
            discounted = originalPrice.subtract(
                    originalPrice.multiply(discountValue).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP));
        } else {
            discounted = originalPrice.subtract(discountValue);
        }
        if (discounted.signum() < 0) {
            discounted = BigDecimal.ZERO;
        }
        return discounted.setScale(2, RoundingMode.HALF_UP);
    }

    PromotionStatus resolveStatus(Instant startTime, Instant endTime, Instant now) {
        if (!startTime.isBefore(endTime)) {
            throw new AppException(ErrorCode.INVALID_PROMOTION_TIME_RANGE);
        }
        if (!now.isBefore(endTime)) {
            return PromotionStatus.DISABLED;
        }
        if (now.isBefore(startTime)) {
            return PromotionStatus.SCHEDULED;
        }
        return PromotionStatus.ACTIVE;
    }

    private void validateRequest(PromotionUpsertRequest request) {
        if (!request.getStartTime().isBefore(request.getEndTime())) {
            throw new AppException(ErrorCode.INVALID_PROMOTION_TIME_RANGE);
        }
        if (request.getType() == PromotionType.FLASH_SALE) {
            for (PromotionItemRequest item : request.getItems()) {
                if (item.getStockLimit() == null || item.getStockLimit() <= 0) {
                    throw new AppException(ErrorCode.FLASH_SALE_STOCK_REQUIRED);
                }
            }
        }
    }

    private int defaultPerUserLimit(Integer value) {
        return value == null || value <= 0 ? 1 : value;
    }

    private boolean hasRemainingFlashSaleStock(PromotionItem item) {
        if (item.getStockLimit() == null) {
            return false;
        }
        return item.getStockLimit() - (item.getSoldQuantity() == null ? 0 : item.getSoldQuantity()) > 0;
    }
}
