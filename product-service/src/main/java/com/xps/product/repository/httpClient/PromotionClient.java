package com.xps.product.repository.httpClient;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.xps.product.dto.ApiResponse;
import com.xps.product.dto.request.PromotionPricingRequest;
import com.xps.product.dto.response.PromotionPricingResponse;

@FeignClient(name = "marketing-service", url = "${app.services.promotion.url}")
public interface PromotionClient {
    @PostMapping("/internal/promotions/normal-sale/quote")
    ApiResponse<PromotionPricingResponse> quoteNormalSale(@RequestBody PromotionPricingRequest request);
}
