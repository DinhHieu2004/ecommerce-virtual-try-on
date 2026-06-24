package com.xps.order.services;

import java.util.Collections;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.xps.order.dto.request.PromotionPricingRequest;
import com.xps.order.dto.response.PromotionPricingResponse;
import com.xps.order.entity.VariantPromotionMirror;
import com.xps.order.mappers.PromotionPricingMapper;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionPricingService {
    VariantPromotionMirrorService variantPromotionMirrorService;
    PromotionPricingMapper promotionPricingMapper;

    public Map<String, PromotionPricingResponse.ItemPricing> quoteByVariantId(PromotionPricingRequest request) {
        if (request == null || request.getItems() == null || request.getItems().isEmpty()) {
            return Collections.emptyMap();
        }

        Map<String, VariantPromotionMirror> bestPromotionByVariantId =
                variantPromotionMirrorService.findBestActivePromotionByVariantIds(request.getItems().stream()
                        .map(PromotionPricingRequest.Item::getVariantId)
                        .toList());

        return request.getItems().stream()
                .map(item -> toItemPricing(item, bestPromotionByVariantId.get(item.getVariantId())))
                .collect(Collectors.toMap(
                        item -> item.getVariantId() + ":" + item.getQuantity(),
                        Function.identity(),
                        (left, right) -> left));
    }

    private PromotionPricingResponse.ItemPricing toItemPricing(
            PromotionPricingRequest.Item item, VariantPromotionMirror mirror) {
        return promotionPricingMapper.toItemPricing(item, mirror);
    }
}
