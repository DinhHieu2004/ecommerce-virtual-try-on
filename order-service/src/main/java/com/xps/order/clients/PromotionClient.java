package com.xps.order.clients;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.xps.order.configuration.AuthenticationRequestInterceptor;
import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.request.PromotionPricingRequest;
import com.xps.order.dto.response.PromotionPricingResponse;

@FeignClient(
        name = "promotion-service",
        url = "${services.promotion.url}",
        configuration = {AuthenticationRequestInterceptor.class})
public interface PromotionClient {
    @PostMapping("/internal/promotions/normal-sale/quote")
    ApiResponse<PromotionPricingResponse> quoteNormalSale(@RequestBody PromotionPricingRequest request);
}
