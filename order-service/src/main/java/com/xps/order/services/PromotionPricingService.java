package com.xps.order.services;

import java.util.Collections;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.xps.order.clients.PromotionClient;
import com.xps.order.dto.request.PromotionPricingRequest;
import com.xps.order.dto.response.PromotionPricingResponse;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class PromotionPricingService {
    PromotionClient promotionClient;

    public Map<String, PromotionPricingResponse.ItemPricing> quoteByVariantId(PromotionPricingRequest request) {
        if (request == null || request.getItems() == null || request.getItems().isEmpty()) {
            return Collections.emptyMap();
        }

        try {
            PromotionPricingResponse response = promotionClient.quoteNormalSale(request).getResult();
            if (response == null || response.getItems() == null) {
                return Collections.emptyMap();
            }

            return response.getItems().stream().collect(Collectors.toMap(
                    item -> item.getVariantId() + ":" + item.getQuantity(),
                    Function.identity(),
                    (left, right) -> left));
        } catch (Exception exception) {
            log.warn("Promotion quote unavailable, fallback to mirrored price", exception);
            return Collections.emptyMap();
        }
    }
}
