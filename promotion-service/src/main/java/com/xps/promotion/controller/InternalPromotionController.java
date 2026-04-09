package com.xps.promotion.controller;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.promotion.dto.ApiResponse;
import com.xps.promotion.dto.request.PromotionPricingRequest;
import com.xps.promotion.dto.response.PromotionPricingResponse;
import com.xps.promotion.service.PromotionPricingService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/internal/promotions")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class InternalPromotionController {
    PromotionPricingService promotionPricingService;

    @PostMapping("/normal-sale/quote")
    ApiResponse<PromotionPricingResponse> quoteNormalSale(@RequestBody @Valid PromotionPricingRequest request) {
        return ApiResponse.<PromotionPricingResponse>builder()
                .result(promotionPricingService.quoteNormalSale(request))
                .build();
    }
}
