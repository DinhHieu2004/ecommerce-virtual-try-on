package com.xps.order.clients;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.xps.order.configuration.AuthenticationRequestInterceptor;
import com.xps.order.dto.ApiResponse;
import com.xps.order.dto.requests.CheckoutVariantDetailsRequest;
import com.xps.order.dto.requests.StockReservationRequest;
import com.xps.order.dto.responses.CheckoutVariantDetailsResponse;

@FeignClient(
        name = "product-service",
        url = "${services.product.url}",
        configuration = {AuthenticationRequestInterceptor.class})
public interface ProductClient {

    @PostMapping("/internal/stock/reserve")
    ApiResponse<Boolean> reserveStock(@RequestBody StockReservationRequest request);

    @PostMapping("/internal/stock/release")
    ApiResponse<Boolean> releaseStock(@RequestBody StockReservationRequest request);

    @PostMapping("/internal/stock/checkout-details")
    ApiResponse<List<CheckoutVariantDetailsResponse>> getCheckoutDetails(
            @RequestBody CheckoutVariantDetailsRequest request);
}
