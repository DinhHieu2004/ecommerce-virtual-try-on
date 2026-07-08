package com.xps.marketing.controller;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.xps.marketing.dto.ApiResponse;
import com.xps.marketing.dto.request.FlashSalePurchaseRequest;
import com.xps.marketing.dto.response.FlashSalePurchaseResponse;
import com.xps.marketing.service.FlashSaleService;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@RestController
@RequestMapping("/flash-sales")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class FlashSaleController {
    FlashSaleService flashSaleService;

    @PostMapping("/{promotionItemId}/purchase")
    ApiResponse<FlashSalePurchaseResponse> purchase(
            @PathVariable String promotionItemId, @RequestBody @Valid FlashSalePurchaseRequest request) {
        return ApiResponse.<FlashSalePurchaseResponse>builder()
                .result(flashSaleService.purchase(promotionItemId, request))
                .build();
    }
}
