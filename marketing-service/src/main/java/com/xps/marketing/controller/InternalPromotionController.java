package com.xps.marketing.controller;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.marketing.dto.ApiResponse;
import com.xps.marketing.dto.request.PromotionPricingRequest;
import com.xps.marketing.dto.response.PromotionPricingResponse;
import com.xps.marketing.service.InternalApiKeyService;
import com.xps.marketing.service.PromotionPricingService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/internal/promotions")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class InternalPromotionController {
    PromotionPricingService promotionPricingService;
    InternalApiKeyService internalApiKeyService;

    @PostMapping("/normal-sale/quote")
    ApiResponse<PromotionPricingResponse> quoteNormalSale(
            @RequestHeader(name = "X-Internal-Api-Key", required = false) String internalApiKey,
            @RequestBody @Valid PromotionPricingRequest request) {
        internalApiKeyService.requireValid(internalApiKey);
        return ApiResponse.<PromotionPricingResponse>builder()
                .result(promotionPricingService.quoteNormalSale(request))
                .build();
    }
}
