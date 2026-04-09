package com.xps.product.service;

import java.time.Instant;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.xps.product.entity.VariantPromotionMirror;
import com.xps.product.repository.VariantPromotionMirrorRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class VariantPromotionMirrorService {
    VariantPromotionMirrorRepository variantPromotionMirrorRepository;

    public Map<String, VariantPromotionMirror> findBestActivePromotionByVariantIds(Collection<String> variantIds) {
        if (variantIds == null || variantIds.isEmpty()) {
            return Collections.emptyMap();
        }

        Instant now = Instant.now();
        return variantPromotionMirrorRepository.findByVariantIdIn(variantIds).stream()
                .filter(mirror -> isActive(mirror, now))
                .collect(Collectors.toMap(
                        VariantPromotionMirror::getVariantId, Function.identity(), this::selectBetterPromotion));
    }

    public VariantPromotionMirror findBestActivePromotionByVariantId(String variantId) {
        if (variantId == null || variantId.isBlank()) {
            return null;
        }

        Instant now = Instant.now();
        return variantPromotionMirrorRepository.findByVariantId(variantId).stream()
                .filter(mirror -> isActive(mirror, now))
                .reduce(this::selectBetterPromotion)
                .orElse(null);
    }

    private boolean isActive(VariantPromotionMirror mirror, Instant now) {
        if (mirror == null || mirror.getPromotionalPrice() == null) {
            return false;
        }
        if (!"ACTIVE".equalsIgnoreCase(mirror.getStatus())) {
            return false;
        }
        if (Boolean.FALSE.equals(mirror.getActive())) {
            return false;
        }
        if (mirror.getStartTime() != null && mirror.getStartTime().isAfter(now)) {
            return false;
        }
        if (mirror.getEndTime() != null && !mirror.getEndTime().isAfter(now)) {
            return false;
        }
        if ("FLASH_SALE".equalsIgnoreCase(mirror.getPromotionType())) {
            return mirror.getAvailableStock() != null && mirror.getAvailableStock() > 0;
        }
        return true;
    }

    private VariantPromotionMirror selectBetterPromotion(VariantPromotionMirror left, VariantPromotionMirror right) {
        Comparator<VariantPromotionMirror> comparator = Comparator.comparing(
                        VariantPromotionMirror::getPromotionalPrice, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(VariantPromotionMirror::getStartTime, Comparator.nullsLast(Comparator.naturalOrder()));
        return comparator.compare(left, right) <= 0 ? left : right;
    }
}
