package com.xps.order.clients;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.xps.order.configuration.AuthenticationRequestInterceptor;
import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.request.PromotionPricingRequest;
import com.xps.order.dto.request.VoucherUsageRequest;
import com.xps.order.dto.request.VoucherValidationRequest;
import com.xps.order.dto.response.OrderDiscountQuoteResponse;
import com.xps.order.dto.response.PromotionPricingResponse;

@FeignClient(
        name = "promotion-service",
        url = "${services.promotion.url}",
        configuration = {AuthenticationRequestInterceptor.class})
public interface PromotionClient {
    @PostMapping("/internal/promotions/normal-sale/quote")
    ApiResponse<PromotionPricingResponse> quoteNormalSale(@RequestBody PromotionPricingRequest request);

    @GetMapping("/internal/order-discounts/sitewide")
    ApiResponse<OrderDiscountQuoteResponse> getActiveSiteWideDiscount();

    @PostMapping("/internal/order-discounts/voucher/validate")
    ApiResponse<OrderDiscountQuoteResponse> validateVoucher(@RequestBody VoucherValidationRequest request);

    @PostMapping("/internal/order-discounts/voucher/usages")
    ApiResponse<Void> recordVoucherUsage(@RequestBody VoucherUsageRequest request);

    @DeleteMapping("/internal/order-discounts/voucher/usages/{orderId}")
    ApiResponse<Void> revokeVoucherUsage(@PathVariable("orderId") String orderId);
}
