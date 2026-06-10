package com.xps.review.repository.httpclient;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.xps.review.dto.ApiResponse;
import com.xps.review.dto.response.PurchaseCheckResponse;
import com.xps.review.configuration.FeignConfiguration;

@FeignClient(name = "order-service", url = "${app.services.order.url}", configuration = FeignConfiguration.class)
public interface OrderClient {

    @GetMapping("${app.services.order.purchase-check-path:/internal/orders/purchases/check}")
    ApiResponse<PurchaseCheckResponse> hasPurchased(
            @RequestParam String userId, @RequestParam String productId);

    @GetMapping("${app.services.order.purchase-item-check-path:/internal/orders/purchases/check-item}")
    ApiResponse<PurchaseCheckResponse> hasPurchasedItem(
            @RequestParam String userId, @RequestParam String orderItemId);
}
