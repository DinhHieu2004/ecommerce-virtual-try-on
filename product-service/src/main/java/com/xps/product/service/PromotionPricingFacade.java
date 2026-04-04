package com.xps.product.service;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.xps.product.dto.request.PromotionPricingRequest;
import com.xps.product.dto.response.PromotionPricingResponse;
import com.xps.product.repository.httpClient.PromotionClient;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class PromotionPricingFacade {
    PromotionClient promotionClient;

    public Map<String, PromotionPricingResponse.ItemPricing> quoteByVariantId(List<PromotionPricingRequest.Item> items) {
        if (items == null || items.isEmpty()) {
            return Collections.emptyMap();
        }

        try {
            PromotionPricingResponse response = promotionClient
                    .quoteNormalSale(PromotionPricingRequest.builder().items(items).build())
                    .getResult();
            if (response == null || response.getItems() == null) {
                return Collections.emptyMap();
            }
            return response.getItems().stream()
                    .collect(Collectors.toMap(PromotionPricingResponse.ItemPricing::getVariantId, Function.identity()));
        } catch (Exception exception) {
            log.warn("Promotion quote unavailable, fallback to base product price", exception);
            return Collections.emptyMap();
        }
    }
}
