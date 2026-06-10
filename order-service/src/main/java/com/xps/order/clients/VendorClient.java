package com.xps.order.clients;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

import com.xps.order.configuration.AuthenticationRequestInterceptor;
import com.xps.order.dto.vendor.ApiResponse;
import com.xps.order.dto.vendor.ShopResponse;

@FeignClient(
        name = "vendor-service",
        url = "${services.vendor.url}",
        configuration = {AuthenticationRequestInterceptor.class})
public interface VendorClient {

    @GetMapping("/vendor/my-shop")
    ApiResponse<ShopResponse> getMyShop();
}
